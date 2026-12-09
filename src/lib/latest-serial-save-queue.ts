/** Serializes writes and drops snapshots that have not started if a newer one arrives. */
export class LatestSerialSaveQueue {
  private tail: Promise<void> = Promise.resolve();
  private latestRevision = 0;

  enqueue<T>(task: () => Promise<T>): Promise<T | undefined> {
    const revision = ++this.latestRevision;
    const result = this.tail.catch(() => undefined).then(async () => {
      if (revision !== this.latestRevision) return undefined;
      return task();
    });
    this.tail = result.then(() => undefined, () => undefined);
    return result;
  }
}
