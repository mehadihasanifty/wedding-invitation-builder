import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NotificationPreferences } from "./notification-preferences";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("NotificationPreferences", () => {
  it("loads preferences and persists a selected opt-out", async () => {
    const requestCalls: RequestInit[] = [];
    const requestUrls: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      requestUrls.push(String(input));
      requestCalls.push(init ?? {});
      return new Response(JSON.stringify({ success: true, message: "Preferences.", data: { invitationEmailsEnabled: true, rsvpEmailsEnabled: true, emailConfigured: true } }), { status: 200, headers: { "content-type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<NotificationPreferences />);
    const invitationToggle = await screen.findByRole("checkbox", { name: /invitation updates/i });
    fireEvent.click(invitationToggle);
    await waitFor(() => expect(requestCalls).toHaveLength(2));
    expect(requestUrls[1]).toContain("/api/users/me/notifications");
    expect(requestCalls[1]).toMatchObject({ method: "PATCH", body: JSON.stringify({ invitationEmailsEnabled: false }) });
  });

  it("shows provider status while still allowing preferences to be set before provider setup", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true, message: "Preferences.", data: { invitationEmailsEnabled: true, rsvpEmailsEnabled: true, emailConfigured: false } }), { status: 200 })));
    render(<NotificationPreferences />);
    expect(await screen.findByText(/Email delivery is not configured yet/i)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /guest rsvp alerts/i })).toHaveProperty("disabled", false);
  });
});
