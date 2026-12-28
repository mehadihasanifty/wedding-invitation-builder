import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap, { generateSitemaps } from "@/lib/sitemap-data";
import { publicInvitationMetadata, publicTemplateMetadata } from "@/lib/seo";

describe("search and social metadata", () => {
  it("creates invitation metadata from public fields and avoids user-authored private text", () => {
    const metadata = publicInvitationMetadata({ slug: "avery-and-jordan", title: "Avery & Jordan — Wedding Invitation", imageUrl: "https://res.cloudinary.com/everafter/image/upload/cover.jpg" }, "https://example.test");
    expect(String(metadata.alternates?.canonical)).toBe("https://example.test/invite/avery-and-jordan");
    expect(metadata.description).toContain("Avery & Jordan");
    expect(metadata.description).not.toContain("event details shared privately");
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(String(metadata.openGraph?.url)).toBe("https://example.test/invite/avery-and-jordan");
    expect(metadata.openGraph).toMatchObject({ images: [{ url: "https://res.cloudinary.com/everafter/image/upload/cover.jpg" }] });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("marks unavailable templates and invitations noindex", () => {
    expect(publicInvitationMetadata(null, "https://example.test").robots).toEqual({ index: false, follow: false });
    expect(publicTemplateMetadata(null, "https://example.test").robots).toEqual({ index: false, follow: false });
  });

  it("generates sitemap IDs in chunks and returns only intended marketing URLs for the static sitemap", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const entries = url.pathname.endsWith("/templates/sitemap")
        ? { entries: [], pagination: { total: 40_001, pages: 2 } }
        : { entries: [], pagination: { total: 1, pages: 1 } };
      return new Response(JSON.stringify({ success: true, data: entries }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const ids = await generateSitemaps();
    expect(ids).toEqual([{ id: "static" }, { id: "templates-1" }, { id: "templates-2" }, { id: "invitations-1" }]);
    const staticEntries = await sitemap({ id: Promise.resolve("static") });
    expect(staticEntries.map(({ url }) => new URL(url).pathname)).toEqual(["/", "/about", "/features", "/templates", "/contact", "/faq", "/help"]);
    expect(staticEntries.some(({ url }) => url.includes("/dashboard") || url.includes("/privacy"))).toBe(false);
    fetchMock.mockRestore();
  });

  it("maps public invitation sitemap entries to absolute canonical URLs", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ success: true, data: { entries: [{ slug: "avery-and-jordan", lastModified: "2026-12-01T00:00:00.000Z" }], pagination: { total: 1, pages: 1 } } }), { status: 200, headers: { "content-type": "application/json" } }));
    const entries = await sitemap({ id: Promise.resolve("invitations-1") });
    expect(entries).toEqual([{ url: expect.stringMatching(/\/invite\/avery-and-jordan$/), lastModified: new Date("2026-12-01T00:00:00.000Z") }]);
    vi.restoreAllMocks();
  });

  it("points robots to the sitemap index without blocking noindex pages from being crawled", () => {
    expect(robots()).toMatchObject({ rules: { userAgent: "*", allow: "/" }, sitemap: "http://localhost:3000/sitemap.xml" });
  });
});
