import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";
import { HelpCenter } from "@/components/site/help-center";
import Link from "next/link";

export const metadata = marketingPageMetadata("Wedding Invitation Builder Help", "Find help for creating, editing, publishing, and sharing a digital wedding invitation.", "/help", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function HelpPage() {
  return <ContentPage title="How can we help?" description="Search practical guides for creating, publishing, sharing, and managing a digital wedding invitation."><p>These guides describe the invitation builder’s current workflows. For help that isn’t covered here, <Link href="/contact">send a support request</Link>.</p><HelpCenter /><p className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground">Still stuck? <Link href="/contact" className="text-primary underline-offset-4 hover:underline">Contact support</Link> and include the page you were using and what happened.</p></ContentPage>;
}
