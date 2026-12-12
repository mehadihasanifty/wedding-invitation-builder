import Link from "next/link";
import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("Contact Everafter", "Contact Everafter for help with the digital wedding invitation builder, templates, or your account.", "/contact", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function ContactPage() {
  const email = clientEnv.NEXT_PUBLIC_SUPPORT_EMAIL;
  return <ContentPage title="Get in touch" description="Need help with an account, invitation, or guest response?"><h2>Support</h2>{email ? <p>Email our support team at <a href={`mailto:${email}`}>{email}</a>. Please do not include passwords or sensitive guest information in your message.</p> : <p>Support contact details have not been configured for this environment. The site owner should set <code>NEXT_PUBLIC_SUPPORT_EMAIL</code> before launch.</p>}<p>For common questions, visit the <Link href="/help">Help Center</Link> or <Link href="/faq">FAQ</Link>.</p></ContentPage>;
}
