import { describe, expect, it, vi } from "vitest";
import { LatestSerialSaveQueue } from "@/lib/latest-serial-save-queue";

describe("LatestSerialSaveQueue", () => {
  it("serializes writes and skips stale queued snapshots", async () => {
    const queue = new LatestSerialSaveQueue();
    const calls: number[] = [];
    let active = 0;
    let maximumActive = 0;
    let releaseFirst: (() => void) | undefined;
    let announceStarted: (() => void) | undefined;
    const firstStarted = new Promise<void>((resolve) => { announceStarted = resolve; });

    const first = queue.enqueue(async () => {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      calls.push(1);
      announceStarted?.();
      await new Promise<void>((resolve) => { releaseFirst = resolve; });
      active -= 1;
    });
    await firstStarted;
    const stale = queue.enqueue(async () => { calls.push(2); });
    const latest = queue.enqueue(async () => {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      calls.push(3);
      active -= 1;
    });

    releaseFirst?.();
    await Promise.all([first, stale, latest]);

    expect(calls).toEqual([1, 3]);
    expect(maximumActive).toBe(1);
  });

  it("continues processing after a failed request so a later retry can save", async () => {
    const queue = new LatestSerialSaveQueue();
    const retry = vi.fn(async () => undefined);

    await expect(queue.enqueue(async () => { throw new Error("offline"); })).rejects.toThrow("offline");
    await queue.enqueue(retry);

    expect(retry).toHaveBeenCalledOnce();
  });
});
