import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/site/content-page";

export const metadata: Metadata = { title: "Terms of service", description: "Draft terms for accounts, wedding invitations, uploaded content and platform use.", robots: { index: false, follow: false } };

export default function TermsPage() {
  return <ContentPage title="Terms of service" description="Draft terms for using the Wedding Invitation Builder." draft>
    <p><strong>Draft — legal review required.</strong> Before launch, the operator must identify the contracting business, applicable jurisdiction, effective date, governing rules, dispute process, and support contact.</p>
    <h2>Accounts</h2><p>Keep account credentials private and provide accurate account details. Notify the operator if you believe your account has been accessed without permission. Account access and recovery are provided through Better Auth.</p>
    <h2>Invitation content and publication</h2><p>You are responsible for content and personal details you add, including deciding which names, family details, dates, venue addresses, photographs and music to share. Upload or publish material only when you have the necessary permission. Draft invitations are available through the owner’s authenticated account. Published invitations and their selected media are intended for public viewing by anyone with the invitation link.</p>
    <h2>Guest information</h2><p>When you enable RSVP, you are responsible for informing invitees how their response information will be used. Guest names, attendance choices, attendee counts and optional notes are available to the invitation owner and are not included in the public invitation response.</p>
    <h2>Acceptable use and moderation</h2><p>Use the platform lawfully and respectfully. Do not infringe rights, publish harmful or unlawful content, attempt unauthorized access, interfere with service operation, or abuse upload and RSVP features. The operator can review reports and restrict accounts or invitations using the available moderation controls. See the <Link href="/acceptable-use">Acceptable Use draft</Link>.</p>
    <h2>Third-party services and availability</h2><p>Authentication email, uploaded media, maps and sharing links may rely on third-party providers with their own terms and availability. The operator must describe support, service availability, liability, termination, governing law and dispute handling before launch.</p>
    <h2>Payments and refunds</h2><p>Paid plans, payment terms, cancellation timing and any refund policy have not been defined in this draft. The operator must publish reviewed terms before introducing paid products or subscriptions. No refund commitment is made here.</p>
  </ContentPage>;
}
