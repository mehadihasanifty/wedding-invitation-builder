import type { Metadata } from "next";

export interface PublicInvitationSeoRecord {
  slug: string;
  title: string;
  imageUrl: string | null;
}

export interface PublicTemplateSeoRecord {
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
}

export function marketingPageMetadata(title: string, description: string, pathname: string, siteUrl: string): Metadata {
  const pageTitle = `${title} | Everafter`;
  const canonical = new URL(pathname, siteUrl);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title: pageTitle, description, type: "website", siteName: "Everafter", url: canonical },
    twitter: { card: "summary", title: pageTitle, description },
  };
}

function unavailableMetadata(title: string): Metadata {
  return { title, robots: { index: false, follow: false } };
}

export function publicInvitationMetadata(invitation: PublicInvitationSeoRecord | null, siteUrl: string): Metadata {
  if (!invitation) return unavailableMetadata("Invitation unavailable");
  const title = invitation.title.trim() || "Wedding invitation";
  const coupleNames = title.replace(/\s*[—-]\s*Wedding Invitation$/i, "").trim();
  const description = coupleNames
    ? `Celebrate with ${coupleNames}. View their wedding invitation and event details.`
    : "View the wedding invitation and celebration details.";
  const canonical = new URL(`/invite/${encodeURIComponent(invitation.slug)}`, siteUrl);
  const images = invitation.imageUrl ? [{ url: invitation.imageUrl, alt: `${title} cover image` }] : undefined;
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "Everafter",
      url: canonical,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      ...(invitation.imageUrl ? { images: [invitation.imageUrl] } : {}),
    },
  };
}

export function publicTemplateMetadata(template: PublicTemplateSeoRecord | null, siteUrl: string): Metadata {
  if (!template) return unavailableMetadata("Invitation design unavailable");
  const title = `${template.name.trim() || "Wedding invitation"} Template`;
  const description = template.description.trim() || "Explore this digital wedding invitation template.";
  const canonical = new URL(`/templates/${encodeURIComponent(template.slug)}`, siteUrl);
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "Everafter",
      url: canonical,
      images: [{ url: template.imageUrl, alt: `${template.name} wedding invitation template` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [template.imageUrl] },
  };
}
