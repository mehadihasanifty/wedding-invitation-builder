import { describe, expect, it } from "vitest";
import { formatInvitationDate, formatInvitationLocalTime, getInvitationTimeZoneLabel, invitationLocalDateTimeToInstant, isValidIanaTimeZone } from "@/lib/invitation-time";

describe("invitation local date and time helpers", () => {
  it("converts venue-local time to the correct instant and abbreviation", () => {
    const instant = invitationLocalDateTimeToInstant("2026-06-05", "09:00", "Asia/Dhaka");
    expect(instant).toBe(Date.parse("2026-06-05T03:00:00.000Z"));
    expect(getInvitationTimeZoneLabel("2026-06-05", "09:00", "Asia/Dhaka")).toBeTruthy();
  });

  it("rejects invalid zones, missing zones, and daylight-saving gap times", () => {
    expect(isValidIanaTimeZone("Asia/Dhaka")).toBe(true);
    expect(isValidIanaTimeZone("Not/A_Time_Zone")).toBe(false);
    expect(invitationLocalDateTimeToInstant("2026-06-05", "09:00", "")).toBeNull();
    expect(invitationLocalDateTimeToInstant("2026-03-08", "02:30", "America/New_York")).toBeNull();
  });

  it("formats the entered calendar date and local time without shifting the event day", () => {
    expect(formatInvitationDate("2026-06-05")).toBeTruthy();
    expect(formatInvitationDate("2026-02-31")).toBe("");
    expect(formatInvitationLocalTime("18:30")).toMatch(/6:30/);
    expect(formatInvitationLocalTime("29:30")).toBe("");
  });
});
