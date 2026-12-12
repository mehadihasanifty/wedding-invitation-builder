export const INVITATION_ANALYTICS_OPT_OUT_KEY = "everafter:invitation-analytics-opt-out";

export function hasInvitationAnalyticsOptOut() {
	try { return window.sessionStorage.getItem(INVITATION_ANALYTICS_OPT_OUT_KEY) === "1"; }
	catch { return false; }
}

export function subscribeToInvitationAnalyticsPreference(listener: () => void) {
	window.addEventListener("everafter:invitation-analytics-preference", listener);
	return () => window.removeEventListener("everafter:invitation-analytics-preference", listener);
}

export function setInvitationAnalyticsOptOut(optedOut: boolean) {
	if (optedOut) window.sessionStorage.setItem(INVITATION_ANALYTICS_OPT_OUT_KEY, "1");
	else window.sessionStorage.removeItem(INVITATION_ANALYTICS_OPT_OUT_KEY);
	window.dispatchEvent(new Event("everafter:invitation-analytics-preference"));
}
