import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { InvitationAnalyticsControl } from "./invitation-analytics-control";
import { hasInvitationAnalyticsOptOut, INVITATION_ANALYTICS_OPT_OUT_KEY } from "@/lib/invitation-analytics-preference";

afterEach(() => { cleanup(); window.sessionStorage.clear(); vi.restoreAllMocks(); });

describe("InvitationAnalyticsControl", () => {
	it("stores an opt-out in this tab and can turn counting back on", async () => {
		render(<InvitationAnalyticsControl />);
		const stopButton = await screen.findByRole("button", { name: "Stop view counting in this tab" });
		fireEvent.click(stopButton);
		expect(hasInvitationAnalyticsOptOut()).toBe(true);
		expect(window.sessionStorage.getItem(INVITATION_ANALYTICS_OPT_OUT_KEY)).toBe("1");
		fireEvent.click(screen.getByRole("button", { name: "Allow view counting in this tab" }));
		expect(hasInvitationAnalyticsOptOut()).toBe(false);
	});
});
