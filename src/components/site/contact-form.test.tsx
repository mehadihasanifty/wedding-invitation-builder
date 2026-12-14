import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ContactForm } from "./contact-form";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("ContactForm", () => {
  it("validates fields before sending a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fireEvent.click(screen.getByRole("button", { name: "Send support request" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits validated contact data and displays its reference", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true, message: "Submitted.", data: { submitted: true, ticketId: "65f123456789012345678901" } }), { status: 201, headers: { "content-type": "application/json" } })));
    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Avery Example" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "avery@example.test" } });
    fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Invitation question" } });
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Please help me update my wedding invitation." } });
    fireEvent.click(screen.getByRole("button", { name: "Send support request" }));
    expect(await screen.findByText(/Reference:/)).toBeTruthy();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
  });

  it("shows a server failure without losing the form workflow", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: false, message: "Too many support requests." }), { status: 429, headers: { "content-type": "application/json" } })));
    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Avery Example" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "avery@example.test" } });
    fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Invitation question" } });
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Please help me update my wedding invitation." } });
    fireEvent.click(screen.getByRole("button", { name: "Send support request" }));
    expect(await screen.findByText("Too many support requests.")).toBeTruthy();
  });
});
