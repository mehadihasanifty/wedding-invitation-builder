import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { HelpCenter } from "./help-center";

describe("HelpCenter", () => {
  it("searches current help articles and reports an empty result", () => {
    render(<HelpCenter />);
    fireEvent.change(screen.getByRole("textbox", { name: "Search help articles" }), { target: { value: "photos audio" } });
    expect(screen.getByText("Upload photos and audio")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Search help articles" }), { target: { value: "nonexistent workflow" } });
    expect(screen.getByText(/No help articles match/)).toBeTruthy();
  });
});
