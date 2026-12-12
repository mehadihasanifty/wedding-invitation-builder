"use client";

import { useEffect, useState } from "react";
import { clientEnv } from "@/lib/env";

type DeletionRequest = { status: "pending" | "processing"; requestedAt: string } | null;
type ResponseBody = { success: boolean; message: string; data?: DeletionRequest | { cancelled: true } };

export function AccountDeletionControl() {
	const [request, setRequest] = useState<DeletionRequest | undefined>(undefined);
	const [confirming, setConfirming] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");

	useEffect(() => {
		let active = true;
		void fetch(new URL("/api/users/me/deletion-request", clientEnv.NEXT_PUBLIC_API_URL), { credentials: "include" })
			.then(async (response) => {
				const body = await response.json() as ResponseBody;
				if (!response.ok || !body.success) throw new Error(body.message || "Account deletion status could not be loaded.");
				if (active) setRequest(body.data as DeletionRequest);
			})
			.catch((cause: unknown) => { if (active) { setRequest(null); setError(cause instanceof Error ? cause.message : "Account deletion status could not be loaded."); } });
		return () => { active = false; };
	}, []);

	async function submit(method: "POST" | "DELETE") {
		setBusy(true); setError(""); setMessage("");
		try {
			const response = await fetch(new URL("/api/users/me/deletion-request", clientEnv.NEXT_PUBLIC_API_URL), { method, credentials: "include" });
			const body = await response.json() as ResponseBody;
			if (!response.ok || !body.success) throw new Error(body.message || "The request could not be completed.");
			if (method === "POST" && body.data && "status" in body.data) setRequest(body.data);
			else setRequest(null);
			setConfirming(false); setMessage(method === "POST" ? "Your account deletion request is now in the administrator review queue." : "Your pending account deletion request was cancelled.");
		} catch (cause) { setError(cause instanceof Error ? cause.message : "The request could not be completed."); }
		finally { setBusy(false); }
	}

	return <section className="border-t border-border pt-8" aria-labelledby="account-deletion-title">
		<h2 id="account-deletion-title" className="text-2xl">Account deletion</h2>
		<p className="mt-2 text-sm leading-6 text-muted-foreground">Submitting a request does not delete anything immediately. During processing, your account access is removed and published invitation links are unpublished. The administrator then removes invitations, guest responses, view records, preferences, and uploaded media. If a media provider fails, cleanup remains retryable.</p>
		{request === undefined ? <p className="mt-4 text-sm text-muted-foreground" role="status">Loading request status…</p> : request ? <div className="mt-4 rounded-xl border border-amber-300/60 bg-amber-50/70 p-4 text-sm"><p role="status">Request status: {request.status}. Submitted {new Date(request.requestedAt).toLocaleString()}.</p>{request.status === "pending" && <button type="button" disabled={busy} onClick={() => void submit("DELETE")} className="mt-3 min-h-10 rounded-full border border-border px-4 font-medium hover:bg-white disabled:opacity-50">{busy ? "Cancelling…" : "Cancel deletion request"}</button>}</div> : confirming ? <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-4"><p className="text-sm leading-6">This sends a request for an administrator to review. If processed, your invitations, RSVP responses, view records, and uploaded files will be deleted.</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void submit("POST")} className="min-h-10 rounded-full bg-destructive px-4 text-sm font-medium text-destructive-foreground disabled:opacity-50">{busy ? "Submitting…" : "Submit deletion request"}</button><button type="button" disabled={busy} onClick={() => setConfirming(false)} className="min-h-10 rounded-full border border-border px-4 text-sm">Keep my account</button></div></div> : <button type="button" disabled={busy} onClick={() => setConfirming(true)} className="mt-4 min-h-10 rounded-full border border-destructive/30 px-4 text-sm font-medium text-destructive hover:bg-destructive/5 disabled:opacity-50">Request account deletion</button>}
		{message && <p className="mt-3 text-sm text-brand-botanical" role="status">{message}</p>}{error && <p className="mt-3 text-sm text-destructive" role="alert">{error}</p>}
	</section>;
}
