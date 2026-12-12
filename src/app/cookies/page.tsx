import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { InvitationAnalyticsControl } from "@/components/site/invitation-analytics-control";

export const metadata: Metadata = { title: "Cookie and browser storage information", description: "Draft information about Everafter authentication cookies and session-only invitation view counting.", robots: { index: false, follow: false } };

export default function CookiesPage() {
	return <ContentPage title="Cookie & browser storage information" description="A practical overview of the browser storage currently used by this application." draft>
		<p><strong>Review required before launch.</strong> Confirm this description against the final production configuration and applicable jurisdictions.</p>
		<h2>Authentication cookies</h2><p>Better Auth uses cookies to maintain signed-in sessions. In production, the application configures these cookies as secure, HTTP-only, and same-site according to the server configuration. These cookies are necessary for sign-in and protected account actions.</p>
		<h2>Invitation view counting</h2><p>When a public invitation loads, the browser creates a random identifier in session storage and sends it to the application to count approximate views. The server stores a hash of that identifier with daily counts; it does not store the visitor’s IP address in the analytics records. The current application does not load third-party advertising or analytics scripts.</p>
		<h2>Preference control</h2><InvitationAnalyticsControl />
		<h2>Other browser storage and external sites</h2><p>Invitation view counting uses session storage, not an analytics cookie. Sign-in, media delivery, and external map or sharing links may involve their own browser behavior and provider policies. Review those providers’ current policies before production launch.</p>
	</ContentPage>;
}
