import { describe, expect, it } from "vitest";
import { validateMediaFile } from "@/lib/media-api";
import { emptyInvitationDraft, invitationDraftDataSchema } from "@/components/builder/invitation-schema";

function file(name: string, type: string, size: number) {
  return { name, type, size } as File;
}

describe("media upload validation", () => {
  it("accepts allowed image and audio formats under their limits", () => {
    expect(validateMediaFile(file("portrait.webp", "image/webp", 1000), "bride-photo")).toBeNull();
    expect(validateMediaFile(file("song.mp3", "audio/mpeg", 1000), "background-audio")).toBeNull();
  });

  it("rejects mismatched formats and oversized uploads", () => {
    expect(validateMediaFile(file("portrait.exe", "image/png", 1000), "gallery-image")).toMatch(/Choose a/);
    expect(validateMediaFile(file("portrait.jpg", "image/jpeg", 11 * 1024 * 1024), "gallery-image")).toMatch(/smaller than/);
    expect(validateMediaFile(file("song.wav", "audio/wav", 21 * 1024 * 1024), "background-audio")).toMatch(/smaller than/);
  });

  it("allows an empty gallery row while a user is still choosing a photo", () => {
    const data = structuredClone(emptyInvitationDraft);
    data.gallery.photos.push({ url: "", altText: "", caption: "" });
    expect(invitationDraftDataSchema.safeParse(data).success).toBe(true);
  });
});
