import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("Digital Wedding Invitation FAQ", "Answers about digital wedding invitations, templates, RSVP options, and sharing your invitation.", "/faq", clientEnv.NEXT_PUBLIC_SITE_URL);

const answers = [
  ["How do I create a wedding invitation?", "Sign in, browse published templates, preview a design, and choose Use this template. The guided builder helps you add names, wedding details, media, and a message. Save a draft before publishing."],
  ["How do I edit an invitation I already started?", "Open My Invitations from your dashboard and choose the invitation you want to edit. A duplicate is created as a separate draft."],
  ["How do I publish an invitation?", "Save your latest draft changes, complete the required couple names, date and time zone, a scheduled event, and venue details, then choose Publish invitation."],
  ["How can I share the invitation?", "After publishing, use the public link, copy-link control, or WhatsApp share action in the publishing panel."],
  ["Can I make a QR code?", "Yes. A QR code for the public URL appears in the publishing panel after the invitation is published."],
  ["How does RSVP work?", "Enable RSVP in the publishing panel. Guests can then submit their attendance choice, and the owner can review and export replies from invitation management."],
  ["How do I add or remove photos?", "Use the Photo and Media section in the editor to upload or remove portraits, a cover image, and gallery images. Uploads require Cloudinary to be configured and accept the listed image formats and size limits."],
  ["How do I recover account access?", "Use Forgot password on the sign-in page. Password recovery is available only when the site operator has configured account email delivery. Otherwise contact support for help."],
  ["Can guests see RSVP responses?", "No. Guest names and response details are available only in the invitation owner’s management area."],
];

export default function FaqPage() {
  return <ContentPage title="Frequently asked questions" description="A few practical answers about building and sharing your invitation."><div className="divide-y divide-border">{answers.map(([question, answer]) => <details key={question} className="group py-5"><summary className="cursor-pointer font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{question}</summary><p className="mb-1 mt-3 text-muted-foreground">{answer}</p></details>)}</div></ContentPage>;
}
