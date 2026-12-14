import Link from "next/link";
import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/site/contact-form";

export const metadata = marketingPageMetadata("Contact support", "Contact support for help with the digital wedding invitation builder, templates, or your account.", "/contact", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function ContactPage() {
  return <ContentPage title="Contact support" description="Send a question about your account, invitation, template, upload, or RSVP."><p>Tell us what you need help with. The form creates a support request with a reference number; sign in to review its status and any reply. Email notifications depend on the support mail configuration.</p><ContactForm /><p className="mt-8 border-t border-border pt-6 text-sm leading-6 text-muted-foreground">You can review requests submitted while signed in from <Link href="/support/tickets" className="text-primary underline-offset-4 hover:underline">Your support requests</Link>. For self-service help, visit the <Link href="/help" className="text-primary underline-offset-4 hover:underline">Help Center</Link> or <Link href="/faq" className="text-primary underline-offset-4 hover:underline">FAQ</Link>.</p></ContentPage>;
}
