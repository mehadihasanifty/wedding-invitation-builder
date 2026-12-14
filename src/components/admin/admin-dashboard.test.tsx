import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminDashboard } from "./admin-dashboard";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("AdminDashboard", () => {
  it("renders platform totals and loads user management on demand", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      success: true,
      message: "Users retrieved.",
      data: { users: [], pagination: { page: 1, limit: 12, total: 0, pages: 0 } },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminDashboard initialOverview={{ users: 15, templates: { total: 9, published: 6 }, invitations: { total: 40, published: 8 }, guestResponses: 11, invitationViews: 125, mediaAssets: 27 }} />);

    expect(screen.getByText("Registered users")).toBeTruthy();
    expect(screen.getByText("125")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "User management" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.getByRole("region", { name: "Platform users" })).toBeTruthy();
    expect(screen.getByText("No users found.")).toBeTruthy();
  });

  it("announces an access error without rendering an admin dataset", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: false, message: "Administrator access is required." }), { status: 403, headers: { "content-type": "application/json" } })));
    render(<AdminDashboard initialOverview={null} />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Administrator access is required."));
  });

  it("lets an administrator edit an existing template and sends the validated fields to the API", async () => {
    const template = { id: "65f123456789012345678901", name: "Garden Vows", slug: "garden-vows", description: "A garden celebration.", category: "ceremony", styles: ["botanical"], colors: ["#ffffff"], tags: ["garden"], previewImageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg", status: "draft", updatedAt: "2026-01-01T00:00:00.000Z" };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/admin/templates") && init?.method === "PATCH") return new Response(JSON.stringify({ success: true, message: "Template updated.", data: { id: template.id, slug: "garden-vows-edited", status: "draft" } }), { status: 200, headers: { "content-type": "application/json" } });
      if (url.includes("/api/admin/templates")) return new Response(JSON.stringify({ success: true, message: "Templates retrieved.", data: { templates: [template], pagination: { page: 1, limit: 12, total: 1, pages: 1 } } }), { status: 200, headers: { "content-type": "application/json" } });
      return new Response(JSON.stringify({ success: true, message: "Overview.", data: { users: 1, templates: { total: 1, published: 0 }, invitations: { total: 0, published: 0 }, guestResponses: 0, invitationViews: 0, mediaAssets: 0 } }), { status: 200, headers: { "content-type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminDashboard initialOverview={{ users: 1, templates: { total: 1, published: 0 }, invitations: { total: 0, published: 0 }, guestResponses: 0, invitationViews: 0, mediaAssets: 0 }} />);
    fireEvent.click(screen.getByRole("tab", { name: "Template moderation" }));
    await waitFor(() => expect(screen.getByText("Garden Vows")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getAllByLabelText("Template name")[1], { target: { value: "Garden Vows Revised" } });
    fireEvent.change(screen.getAllByLabelText("Slug")[1], { target: { value: "garden-vows-edited" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => String(input).includes("/api/admin/templates/") && init?.method === "PATCH")).toBe(true));
    expect(await screen.findByText("Template changes saved.")).toBeTruthy();
  });

  it("restricts an invitation from public access and records the moderation reason", async () => {
    const invitation = { id: "65f123456789012345678901", ownerId: "member-123", names: "Avery & Jordan", templateName: "Garden Vows", status: "published", publicSlug: "avery-and-jordan", moderationStatus: "active", moderationReason: null, updatedAt: "2026-01-01T00:00:00.000Z" };
    let restricted = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/moderation") && init?.method === "PATCH") { restricted = true; return new Response(JSON.stringify({ success: true, message: "Invitation restricted.", data: { id: invitation.id, status: "restricted", reason: "Reported content" } }), { status: 200, headers: { "content-type": "application/json" } }); }
      return new Response(JSON.stringify({ success: true, message: "Invitations retrieved.", data: { invitations: [{ ...invitation, moderationStatus: restricted ? "restricted" : "active", moderationReason: restricted ? "Reported content" : null }], pagination: { page: 1, limit: 12, total: 1, pages: 1 } } }), { status: 200, headers: { "content-type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "prompt").mockReturnValue("Reported content");
    render(<AdminDashboard initialOverview={{ users: 1, templates: { total: 1, published: 1 }, invitations: { total: 1, published: 1 }, guestResponses: 0, invitationViews: 0, mediaAssets: 0 }} />);
    fireEvent.click(screen.getByRole("tab", { name: "Invitation moderation" }));
    await screen.findByText("Avery & Jordan");
    fireEvent.click(screen.getByRole("button", { name: "Restrict public access" }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => String(input).includes("/moderation") && init?.method === "PATCH" && JSON.parse(String(init.body)).reason === "Reported content")).toBe(true));
    expect(await screen.findByText("Restricted: Reported content")).toBeTruthy();
  });

  it("lets an administrator filter support requests and save a private reply", async () => {
    const ticket = { id: "65f123456789012345678901", name: "Avery Example", email: "avery@example.test", subject: "Invitation question", category: "invitation", message: "Please help me change the wedding date on my invitation.", status: "open", adminResponse: null, adminRespondedAt: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/admin/support/tickets/") && init?.method === "PATCH") return new Response(JSON.stringify({ success: true, message: "Updated.", data: { ...ticket, status: JSON.parse(String(init.body)).status, adminResponse: JSON.parse(String(init.body)).response } }), { status: 200, headers: { "content-type": "application/json" } });
      if (url.includes("/api/admin/support/tickets")) return new Response(JSON.stringify({ success: true, message: "Requests retrieved.", data: { tickets: [ticket], pagination: { page: 1, limit: 12, total: 1, pages: 1 } } }), { status: 200, headers: { "content-type": "application/json" } });
      return new Response(JSON.stringify({ success: true, message: "Overview.", data: { users: 1, templates: { total: 1, published: 0 }, invitations: { total: 0, published: 0 }, guestResponses: 0, invitationViews: 0, mediaAssets: 0 } }), { status: 200, headers: { "content-type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminDashboard initialOverview={{ users: 1, templates: { total: 1, published: 0 }, invitations: { total: 0, published: 0 }, guestResponses: 0, invitationViews: 0, mediaAssets: 0 }} />);
    fireEvent.click(screen.getByRole("tab", { name: "Support inbox" }));
    await screen.findByText("Invitation question");
    fireEvent.change(screen.getByLabelText("Reply"), { target: { value: "Please open the editor and update the event date in your draft." } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => String(input).includes("/api/admin/support/tickets/") && init?.method === "PATCH" && JSON.parse(String(init.body)).response.includes("open the editor"))).toBe(true));
  });
});
