"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMySupportTickets, type SupportTicket } from "@/lib/support-api";

export function SupportTicketHistory() {
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void getMySupportTickets(controller.signal).then((result) => setTickets(result.tickets)).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Your support requests could not be loaded.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  return <section aria-labelledby="support-requests-title" className="mt-12 border-t border-border pt-8">
    <h2 id="support-requests-title" className="font-heading text-2xl">Your support requests</h2>
    <p className="mt-2 text-sm leading-6 text-muted-foreground">Check request status and read any replies from support.</p>
    {loading && <p role="status" className="mt-5 text-sm text-muted-foreground">Loading your requests…</p>}
    {error && <div className="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"><p role="alert">{error}</p><button type="button" onClick={() => { setLoading(true); setError(""); setAttempt((value) => value + 1); }} className="mt-3 min-h-10 rounded-full border border-destructive/30 px-4 font-medium">Try again</button></div>}
    {!loading && !error && tickets?.length === 0 && <p className="mt-5 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">You haven’t submitted any support requests from this account.</p>}
    {!loading && !error && tickets && tickets.length > 0 && <div className="mt-5 space-y-3">{tickets.map((ticket) => <article key={ticket.id} className="rounded-2xl border border-border/70 bg-card p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs capitalize text-brand-botanical">{ticket.category} · {ticket.status.replace("-", " ")}</p><h3 className="mt-1 font-medium">{ticket.subject}</h3></div><time className="text-xs text-muted-foreground" dateTime={ticket.updatedAt}>Updated {new Date(ticket.updatedAt).toLocaleDateString()}</time></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{ticket.message}</p>{ticket.adminResponse && <div className="mt-4 rounded-xl bg-secondary/60 p-4"><p className="text-xs font-semibold">Support reply</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{ticket.adminResponse}</p>{ticket.adminRespondedAt && <time className="mt-2 block text-xs text-muted-foreground" dateTime={ticket.adminRespondedAt}>{new Date(ticket.adminRespondedAt).toLocaleString()}</time>}</div>}<p className="mt-3 break-all text-[11px] text-muted-foreground">Reference: {ticket.id}</p></article>)}</div>}
    <Link href="/help" className="mt-6 inline-flex min-h-10 items-center text-sm text-primary underline-offset-4 hover:underline">Browse the Help Center</Link>
  </section>;
}
