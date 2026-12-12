import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clientEnv } from "@/lib/env";
import { PublicInvitationExperience } from "@/components/invitations/public-invitation-experience";
import { getInvitationForMetadata } from "@/lib/public-seo-data";
import { publicInvitationMetadata } from "@/lib/seo";

type PublicPageProps = { params: Promise<{ slug: string }> };

export const instant = false;

export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await getInvitationForMetadata(slug);
  const image = invitation ? invitation.data.gallery.coverImage?.url || invitation.artworkUrl : null;
  return publicInvitationMetadata(invitation ? {
    slug: invitation.slug,
    title: invitation.title,
    imageUrl: image,
  } : null, clientEnv.NEXT_PUBLIC_SITE_URL);
}

export default async function PublicInvitationPage({ params }: PublicPageProps) {
  const { slug } = await params;
  const invitation = await getInvitationForMetadata(slug);
  if (!invitation) notFound();
  return <PublicInvitationExperience invitation={invitation} />;
}
