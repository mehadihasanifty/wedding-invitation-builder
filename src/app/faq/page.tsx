import { ContentPage } from "@/components/site/content-page";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("Digital Wedding Invitation FAQ", "Answers about digital wedding invitations, templates, RSVP options, and sharing your invitation.", "/faq", clientEnv.NEXT_PUBLIC_SITE_URL);

const answers = [
  ["Can I keep my invitation private while I work?", "Yes. Invitations remain drafts until you publish them. Only published invitations are available through the public invitation page."],
  ["Can guests open an invitation on a phone?", "Yes. Public invitation pages are designed to adapt to small screens and can be opened from a shared link or QR code."],
  ["Can I collect RSVP replies?", "You can enable RSVP for an invitation. Replies are visible in its owner dashboard."],
  ["Can I change a published invitation later?", "You can edit your invitation and manage its published status and public link from the builder."],
];

export default function FaqPage() {
  return <ContentPage title="Frequently asked questions" description="A few practical answers about building and sharing your invitation."><div className="divide-y divide-border">{answers.map(([question, answer]) => <details key={question} className="group py-5"><summary className="cursor-pointer font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{question}</summary><p className="mb-1 mt-3 text-muted-foreground">{answer}</p></details>)}</div></ContentPage>;
}
