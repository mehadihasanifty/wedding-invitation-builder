import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AccountDeletionControl } from "./account-deletion-control";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("AccountDeletionControl", () => {
	it("submits and cancels an account deletion request without deleting immediately", async () => {
		const calls: RequestInit[] = [];
		const urls: string[] = [];
		const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
			urls.push(String(input));
			calls.push(init ?? {});
			const method = init?.method ?? "GET";
			const data = method === "GET" ? null : method === "POST" ? { status: "pending", requestedAt: "2026-12-12T00:00:00.000Z" } : { cancelled: true };
			return new Response(JSON.stringify({ success: true, message: "Complete.", data }), { status: 200, headers: { "content-type": "application/json" } });
		});
		vi.stubGlobal("fetch", fetchMock);
		render(<AccountDeletionControl />);
		fireEvent.click(await screen.findByRole("button", { name: "Request account deletion" }));
		expect(screen.getByText(/does not delete anything immediately/i)).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Submit deletion request" }));
		await screen.findByText(/administrator review queue/i);
		expect(calls.at(-1)?.method).toBe("POST");
		fireEvent.click(screen.getByRole("button", { name: "Cancel deletion request" }));
		await screen.findByText(/request was cancelled/i);
		expect(calls.at(-1)?.method).toBe("DELETE");
		expect(urls[1]).toContain("/api/users/me/deletion-request");
		await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
	});
});
