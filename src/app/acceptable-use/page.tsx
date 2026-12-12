import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";

export const metadata: Metadata = { title: "Acceptable use", description: "Draft acceptable-use guidance for the Wedding Invitation Builder.", robots: { index: false, follow: false } };

export default function AcceptableUsePage() {
	return <ContentPage title="Acceptable use" description="Draft rules for using the Wedding Invitation Builder responsibly." draft>
		<p><strong>Review required before launch.</strong> The service operator should review and adapt these rules for the final service and applicable jurisdiction.</p>
		<h2>Use content you are allowed to share</h2><p>Only upload photographs, audio, text, and other material that you have permission to use. Consider the privacy and expectations of people shown or named in an invitation, especially when publishing details to a public link.</p>
		<h2>Do not misuse the service</h2><ul><li>Do not use the platform to violate another person’s rights or privacy.</li><li>Do not publish unlawful, abusive, deceptive, or harmful content.</li><li>Do not attempt unauthorized access, interfere with the platform, or abuse public RSVP and upload endpoints.</li><li>Do not use the platform to send unsolicited bulk messages.</li></ul>
		<h2>Reports and moderation</h2><p>The application includes administrator controls to restrict invitations and user accounts. The operator must publish a monitored reporting contact and document review and appeal procedures before launch.</p>
	</ContentPage>;
}
