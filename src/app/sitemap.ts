import type { MetadataRoute } from "next";
import { clientEnv } from "@/lib/env";

const staticPages = ["/", "/about", "/features", "/templates", "/contact", "/faq", "/help"];
type SitemapKind = "templates" | "invitations";
type SitemapData = { entries: { slug: string; lastModified: string }[]; pagination: { total: number; pages: number } };
type SitemapEnvelope = { success: boolean; data?: SitemapData };

async function getSitemapData(kind: SitemapKind, page?: number): Promise<SitemapData | null> {
  try {
    const pathname = kind === "templates" ? "/api/templates/sitemap" : "/api/invitations/public/sitemap";
    const url = new URL(pathname, clientEnv.NEXT_PUBLIC_API_URL);
    if (page !== undefined) url.searchParams.set("page", String(page));
    const response = await fetch(url, { next: { revalidate: 3600 } });
    const body = await response.json() as SitemapEnvelope;
    return response.ok && body.success && body.data ? body.data : null;
  } catch {
    return null;
  }
}

export async function generateSitemaps() {
  const [templates, invitations] = await Promise.all([
    getSitemapData("templates"),
    getSitemapData("invitations"),
  ]);
  return [
    { id: "static" },
    ...Array.from({ length: templates?.pagination.pages ?? 0 }, (_, index) => ({ id: `templates-${index + 1}` })),
    ...Array.from({ length: invitations?.pagination.pages ?? 0 }, (_, index) => ({ id: `invitations-${index + 1}` })),
  ];
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const sitemapId = await id;
  if (sitemapId === "static") {
    return staticPages.map((path) => ({ url: new URL(path, clientEnv.NEXT_PUBLIC_SITE_URL).toString() }));
  }

  const match = /^(templates|invitations)-(\d+)$/.exec(sitemapId);
  if (!match) return [];
  const kind = match[1] as SitemapKind;
  const page = Number(match[2]);
  if (!Number.isSafeInteger(page) || page < 1) return [];
  const data = await getSitemapData(kind, page);
  const pathname = kind === "templates" ? "/templates" : "/invite";
  return (data?.entries ?? []).map(({ slug, lastModified }) => ({
    url: new URL(`${pathname}/${encodeURIComponent(slug)}`, clientEnv.NEXT_PUBLIC_SITE_URL).toString(),
    lastModified: new Date(lastModified),
  }));
}

