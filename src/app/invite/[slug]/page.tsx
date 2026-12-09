import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicInvitation } from "@/lib/invitation-api";
import { clientEnv } from "@/lib/env";
import { PublicInvitationExperience } from "@/components/invitations/public-invitation-experience";

type PublicPageProps = { params: Promise<{ slug: string }> };

export const instant = false;

async function loadInvitation(slug: string) {
  try { return await getPublicInvitation(slug); }
  catch { return null; }
}

export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await loadInvitation(slug);
  if (!invitation) return { title: "Invitation not found", robots: { index: false, follow: false } };
  const canonical = new URL(`/invite/${encodeURIComponent(invitation.slug)}`, clientEnv.NEXT_PUBLIC_SITE_URL);
  const image = invitation.data.gallery.coverImage?.url || invitation.artworkUrl;
  return {
    title: invitation.title,
    description: invitation.description,
    alternates: { canonical },
    openGraph: {
      title: invitation.title,
      description: invitation.description,
      type: "website",
      url: canonical,
      ...(image ? { images: [{ url: image, alt: `${invitation.title} cover image` }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title: invitation.title, description: invitation.description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function PublicInvitationPage({ params }: PublicPageProps) {
  const { slug } = await params;
  const invitation = await loadInvitation(slug);
  if (!invitation) notFound();
  return <PublicInvitationExperience invitation={invitation} />;
}
