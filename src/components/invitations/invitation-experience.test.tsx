import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InvitationExperience } from "@/components/invitations/invitation-experience";

vi.mock("motion/react", () => ({ motion: { span: "span" }, useReducedMotion: () => true }));
vi.mock("gsap", () => ({ gsap: { context: (callback: () => void) => { callback(); return { revert: vi.fn() }; }, set: vi.fn(), timeline: vi.fn() } }));

describe("InvitationExperience", () => {
  it("opens accessibly without motion and keeps the invitation content available", () => {
    render(<InvitationExperience title="Avery and Jordan"><p>Celebration details</p></InvitationExperience>);
    const details = screen.getByText("Open your invitation").closest("details");
    expect(details).not.toHaveAttribute("open");

    fireEvent.click(screen.getByText("Open your invitation"));
    fireEvent(details!, new Event("toggle"));

    expect(details).toHaveAttribute("open");
    expect(screen.getByText("Celebration details")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("invitation is ready to explore");
    expect(details?.querySelector(".invitation-envelope")).toHaveAttribute("hidden");
  });
});
