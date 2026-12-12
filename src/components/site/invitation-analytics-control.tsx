"use client";

import { useSyncExternalStore, useState } from "react";
import { hasInvitationAnalyticsOptOut, setInvitationAnalyticsOptOut, subscribeToInvitationAnalyticsPreference } from "@/lib/invitation-analytics-preference";

export function InvitationAnalyticsControl() {
	const optedOut = useSyncExternalStore(subscribeToInvitationAnalyticsPreference, hasInvitationAnalyticsOptOut, () => false);
	const [error, setError] = useState("");
	function updatePreference(next: boolean) {
		setError("");
		try {
			setInvitationAnalyticsOptOut(next);
		} catch { setError("Your browser blocked session storage, so this setting could not be saved."); }
	}

	return <section id="analytics-settings" aria-labelledby="analytics-settings-title" className="not-prose rounded-2xl border border-border bg-card p-5">
		<h2 id="analytics-settings-title" className="font-heading text-xl">Optional invitation view counting</h2>
		<p className="mt-2 text-sm leading-6 text-muted-foreground">Control whether this browser tab sends approximate view counts for public invitations. This preference is stored only in this tab’s session storage; changing it does not remove a view already sent.</p>
		<div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" onClick={() => updatePreference(!optedOut)} className="min-h-10 rounded-full border border-border px-4 text-sm font-medium hover:bg-secondary">{optedOut ? "Allow view counting in this tab" : "Stop view counting in this tab"}</button><span role="status" className="text-xs text-muted-foreground">{optedOut ? "View counting is off for this tab." : "View counting is on for this tab."}</span></div>
		{error && <p className="mt-3 text-xs text-destructive" role="alert">{error}</p>}
	</section>;
}
