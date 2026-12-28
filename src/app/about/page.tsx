import Link from "next/link";
import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("About Everafter", "Learn about the Everafter digital wedding invitation builder and how couples can bring their celebration details together.", "/about", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function AboutPage() {
  return <ContentPage title="An invitation that feels like you." description="Everafter is a digital wedding invitation builder designed to help couples bring their celebration details together in one shareable place."><h2>A thoughtful place for the details</h2><p>Choose a design, add the information your guests need, and share the public link when your invitation is ready. Each couple can shape the content and presentation around their day.</p><h2>Made for phones and sharing</h2><p>Guests can open a published invitation from a link or QR code. Optional RSVP lets the couple collect replies and review them in the invitation dashboard.</p><p><Link href="/templates">Explore invitation templates</Link></p></ContentPage>;
}
