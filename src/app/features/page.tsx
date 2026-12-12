import Link from "next/link";
import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("Digital Wedding Invitation Features", "Explore the template, editing, sharing, and RSVP tools available in the Everafter wedding invitation builder.", "/features", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function FeaturesPage() {
  return <ContentPage title="The details, beautifully together." description="A guided set of tools for creating, sharing, and managing a digital wedding invitation."><h2>Design and customize</h2><p>Start with a template, add the couple and family details, events, venue, message, photos, and optional music. Preview the invitation while you edit.</p><h2>Save and share</h2><p>Keep an invitation as a private draft until it is ready. Publishing creates a unique public link that can be shared directly or through a QR code.</p><h2>Stay organized</h2><p>Manage invitations from your dashboard. When RSVP is enabled, guests can respond and the couple can review replies privately.</p><p><Link href="/builder/new">Start an invitation</Link></p></ContentPage>;
}
