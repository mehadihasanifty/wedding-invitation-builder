"use client";

import { useEffect, useState } from "react";
import { Download, LoaderCircle, Search, UsersRound, Eye, CalendarHeart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { exportGuestResponses, getGuestResponses, getInvitationAnalytics, type GuestResponseList, type InvitationAnalytics } from "@/lib/invitation-api";

type GuestStatus = "all" | "attending" | "declined";

function CountCard({ label, count, icon: Icon }: { label: string; count: number; icon: typeof UsersRound }) {
  return <div className="rounded-2xl border border-border/80 bg-background/70 p-4"><span className="grid size-9 place-items-center rounded-full bg-secondary text-brand-botanical"><Icon aria-hidden="true" className="size-4" /></span><p className="mt-3 text-xs uppercase tracking-[0.12em] text-muted-foreground">{label}</p><p className="mt-1 font-heading text-3xl tabular-nums">{count.toLocaleString()}</p></div>;
}

function readableDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function InvitationGuestsPanel({ invitationId, title, onClose }: { invitationId: string; title: string; onClose: () => void }) {
  const [guests, setGuests] = useState<GuestResponseList | null>(null);
  const [analytics, setAnalytics] = useState<InvitationAnalytics | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<GuestStatus>("all");
  const [page, setPage] = useState(1);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [analyticsError, setAnalyticsError] = useState("");
  const [exporting, setExporting] = useState(false);
  const queryKey = JSON.stringify([invitationId, search, status, page]);
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    void getGuestResponses(invitationId, { q: search, status, page, limit: 10 }, controller.signal)
      .then((data) => { setGuests(data); setError(""); if (data.pagination.pages > 0 && page > data.pagination.pages) setPage(data.pagination.pages); })
      .catch((cause: unknown) => { if (!(cause instanceof Error && cause.name === "AbortError")) setError(cause instanceof Error ? cause.message : "Guest responses could not be loaded."); })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(queryKey); });
    return () => controller.abort();
  }, [invitationId, page, queryKey, search, status]);

  useEffect(() => {
    const controller = new AbortController();
    void getInvitationAnalytics(invitationId, controller.signal).then(setAnalytics)
      .catch((cause: unknown) => { if (!(cause instanceof Error && cause.name === "AbortError")) setAnalyticsError(cause instanceof Error ? cause.message : "Analytics could not be loaded."); });
    return () => controller.abort();
  }, [invitationId]);

  async function downloadCsv() {
    setExporting(true);
    setError("");
    try {
      const blob = await exportGuestResponses(invitationId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wedding"}-guest-list.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The guest list could not be exported.");
    } finally { setExporting(false); }
  }

  const activityMaximum = Math.max(1, ...(analytics?.activity.map((day) => day.views) ?? []));
  return <section aria-labelledby="guest-panel-title" className="mt-5 rounded-[2rem] border border-border/80 bg-card/70 p-5 shadow-soft sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.18em] text-brand-botanical">INVITATION INSIGHTS</p><h3 id="guest-panel-title" className="mt-2 font-heading text-2xl">Guest responses · {title}</h3><p className="mt-1 text-sm text-muted-foreground">Guest details and activity are visible only in your account.</p></div><button type="button" onClick={onClose} className="min-h-10 rounded-full border border-border px-4 text-xs font-medium hover:bg-secondary">Close</button></div>
    {analyticsError && <p role="alert" className="mt-5 rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive">{analyticsError}</p>}
    {analytics ? <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><CountCard label="Invitation views" count={analytics.views} icon={Eye} /><CountCard label="Unique sessions" count={analytics.uniqueVisits} icon={UsersRound} /><CountCard label="RSVP responses" count={analytics.rsvp.totalResponses} icon={CalendarHeart} /><CountCard label="Attending" count={analytics.rsvp.attending} icon={UsersRound} /><CountCard label="People attending" count={analytics.rsvp.attendees} icon={UsersRound} /></div> : <div role="status" className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading invitation insights…</div>}
    {analytics && <div className="mt-5 rounded-2xl border border-border/80 bg-background/70 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-medium">Recent activity</h4><p className="mt-1 text-xs text-muted-foreground">Daily views, guest replies, and attending party sizes for the last 30 days.</p></div><p className="max-w-md text-right text-[0.68rem] leading-5 text-muted-foreground">{analytics.uniqueVisitsNote}</p></div><div className="mt-5 grid grid-cols-10 gap-2 sm:grid-cols-15" aria-label="Daily invitation activity for the last 30 days">{analytics.activity.map((day) => <div key={day.date} title={`${day.date}: ${day.views} views · ${day.responses} replies`} className="flex min-w-0 flex-col items-center gap-2"><div className="flex h-16 w-full items-end overflow-hidden rounded-lg bg-secondary/60"><div className="w-full rounded-t-md bg-brand-rose-gold/80" style={{ height: `${day.views ? Math.max(10, (day.views / activityMaximum) * 100) : 0}%` }} /></div><span className="text-[0.55rem] text-muted-foreground">{new Intl.DateTimeFormat(undefined, { day: "numeric" }).format(new Date(`${day.date}T00:00:00Z`))}</span></div>)}</div></div>}
    <div className="mt-7 flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between"><div><h4 className="font-heading text-xl">Guest list</h4><p className="mt-1 text-xs text-muted-foreground">{guests ? `${guests.summary.totalResponses} total replies · ${guests.summary.declined} declined` : "Responses are loaded securely for this invitation."}</p></div><button type="button" onClick={() => void downloadCsv()} disabled={exporting || !guests?.summary.totalResponses} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-border px-4 text-xs font-medium hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"><Download aria-hidden="true" className="size-3.5" />{exporting ? "Preparing…" : "Export CSV"}</button></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]"><label className="relative block"><span className="sr-only">Search guests</span><Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={searchInput} onChange={(event) => setSearchInput(event.currentTarget.value)} placeholder="Search guest name" className="h-11 rounded-full pl-10" /></label><label className="flex h-11 items-center gap-2 rounded-full border border-input bg-background px-4 text-xs text-muted-foreground"><span>Status</span><select aria-label="Filter guests by RSVP" value={status} onChange={(event) => { setStatus(event.currentTarget.value as GuestStatus); setPage(1); }} className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"><option value="all">All replies</option><option value="attending">Attending</option><option value="declined">Declined</option></select></label></div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
    <div className="mt-4 overflow-x-auto rounded-xl border border-border/70"><table className="w-full min-w-[680px] border-collapse text-left text-sm"><thead className="bg-secondary/55 text-xs text-muted-foreground"><tr><th scope="col" className="px-4 py-3 font-medium">Guest</th><th scope="col" className="px-4 py-3 font-medium">Reply</th><th scope="col" className="px-4 py-3 font-medium">Party</th><th scope="col" className="px-4 py-3 font-medium">Message</th><th scope="col" className="px-4 py-3 font-medium">Received</th></tr></thead><tbody className="divide-y divide-border/70">{loading && !guests ? <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading guest responses…</td></tr> : guests?.responses.map((guest) => <tr key={guest.id} className="align-top"><td className="px-4 py-3 font-medium">{guest.guestName}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs ${guest.response === "attending" ? "bg-emerald-50 text-emerald-800" : "bg-secondary text-muted-foreground"}`}>{guest.response === "attending" ? "Attending" : "Declined"}</span></td><td className="px-4 py-3 tabular-nums">{guest.attendeeCount}</td><td className="max-w-xs whitespace-pre-wrap break-words px-4 py-3 text-xs text-muted-foreground">{guest.message || "—"}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{readableDate(guest.createdAt)}</td></tr>)}{!loading && guests?.responses.length === 0 && <tr><td colSpan={5} className="px-4 py-9 text-center text-sm text-muted-foreground">{search || status !== "all" ? "No guest replies match these filters." : "No guest replies yet. Published invitations with RSVP enabled can receive responses here."}</td></tr>}</tbody></table></div>
    {guests && guests.pagination.pages > 1 && <div className="mt-4 flex items-center justify-between"><p className="text-xs text-muted-foreground">Page {page} of {guests.pagination.pages}</p><div className="flex gap-2"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="min-h-9 rounded-full border border-border px-4 text-xs disabled:opacity-50">Previous</button><button type="button" disabled={page >= guests.pagination.pages || loading} onClick={() => setPage((current) => current + 1)} className="min-h-9 rounded-full border border-border px-4 text-xs disabled:opacity-50">Next</button></div></div>}
  </section>;
}
