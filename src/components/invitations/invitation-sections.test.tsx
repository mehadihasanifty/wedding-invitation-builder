import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { emptyInvitationDraft } from "@/components/builder/invitation-schema";
import { CoverSection, MusicSection, ScheduleSection, VenueSection } from "@/components/invitations/invitation-sections";

describe("interactive invitation information sections", () => {
  it("orders multiple events by their venue-local date and time", () => {
    const data = {
      ...structuredClone(emptyInvitationDraft),
      dateTime: { weddingDate: "2026-06-05", weddingTime: "09:00", timeZone: "Asia/Dhaka" },
      eventSchedule: { events: [
        { title: "Reception", date: "2026-06-05", time: "18:30", venueName: "Hall", address: "Dhaka" },
        { title: "Ceremony", date: "2026-06-05", time: "09:00", venueName: "Garden", address: "Dhaka" },
      ] },
    };
    render(<ScheduleSection data={data} title="Schedule" accent="#a76552" />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["Ceremony", "Reception"]);
    expect(screen.getAllByRole("link", { name: /Map this event/ })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /Map this event/ })[0]).toHaveAttribute("target", "_blank");
  });

  it("generates a Google Maps search for a venue address in a new tab", () => {
    const data = { ...structuredClone(emptyInvitationDraft), venue: { ...emptyInvitationDraft.venue, name: "Garden Hall", city: "Dhaka", country: "Bangladesh" } };
    render(<VenueSection data={data} title="Venue" accent="#a76552" />);
    const link = screen.getByRole("link", { name: /View in Google Maps/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link.getAttribute("href")).toContain("google.com/maps/search");
  });

  it("handles a past wedding start time without displaying a negative countdown", () => {
    const data = { ...structuredClone(emptyInvitationDraft), dateTime: { weddingDate: "2020-06-05", weddingTime: "09:00", timeZone: "Asia/Dhaka" } };
    render(<CoverSection data={data} title="Invitation" accent="#a76552" showEmptyState />);
    expect(screen.getByRole("status")).toHaveTextContent("scheduled start time has passed");
    expect(screen.queryByText(/days until/)).not.toBeInTheDocument();
  });

  it("shows preview-only empty states and never autoplays music", () => {
    const data = structuredClone(emptyInvitationDraft);
    render(<><ScheduleSection data={data} title="Schedule" accent="#a76552" showEmptyState /><VenueSection data={data} title="Venue" accent="#a76552" showEmptyState /><MusicSection data={data} title="Music" accent="#a76552" showEmptyState /></>);
    expect(screen.getByText(/Add the ceremony, reception/)).toBeInTheDocument();
    expect(screen.getByText(/Venue details will be shared soon/)).toBeInTheDocument();
    expect(screen.getByText(/only play when a guest presses play/)).toBeInTheDocument();

    const musicData = { ...data, music: { trackTitle: "Processional", trackUrl: "https://res.cloudinary.com/example/video/upload/song.mp3" } };
    const { container } = render(<MusicSection data={musicData} title="Music" accent="#a76552" />);
    expect(screen.getByRole("button", { name: "Play background music" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Mute background music" })).toHaveAttribute("aria-pressed", "false");
    const audio = container.querySelector("audio");
    expect(audio).toHaveAttribute("preload", "none");
    expect(audio).not.toHaveAttribute("autoplay");
    expect(within(container).getByRole("button", { name: "Play background music" })).toBeInTheDocument();
  });
});
