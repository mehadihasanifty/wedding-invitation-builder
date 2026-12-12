import Link from "next/link";
import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("Wedding Invitation Builder Help", "Find help for creating, editing, publishing, and sharing a digital wedding invitation.", "/help", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function HelpPage() {
  return <ContentPage title="How can we help?" description="Find guidance for the main invitation workflows."><h2>Getting started</h2><p>Browse the <Link href="/templates">template gallery</Link>, choose a design, and use the guided builder to add your wedding details.</p><h2>Saving and publishing</h2><p>Save a draft as you work. Review the invitation before publishing; the public link is available to anyone who has it.</p><h2>Guest replies</h2><p>Enable RSVP in the publishing panel and review replies from your invitation dashboard. Guest responses are not displayed on the public invitation.</p><p>For account or technical help, visit the <Link href="/contact">contact page</Link>.</p></ContentPage>;
}
