import { clientEnv } from "@/lib/env";
import { generateSitemaps } from "@/lib/sitemap-data";

export async function GET() {
  const shards = await generateSitemaps();
  const urls = shards.map(({ id }) => new URL(`/sitemap/${encodeURIComponent(id)}.xml`, clientEnv.NEXT_PUBLIC_SITE_URL).toString());
  const xml = `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<sitemap><loc>${url.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</loc></sitemap>`).join("")}</sitemapindex>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=3600" } });
}
