"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, FileHeart, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { InvitationCard } from "@/components/dashboard/invitation-card";
import { InvitationGuestsPanel } from "@/components/dashboard/invitation-guests-panel";
import { deleteInvitationDraft, duplicateInvitationDraft, getInvitationDrafts, type InvitationListItem, type InvitationListResult } from "@/lib/invitation-api";

type StatusFilter = "all" | "draft" | "published";
type SortOrder = "recent" | "oldest" | "names";
type BusyAction = { id: string; kind: "duplicate" | "delete" } | null;

function InvitationCardSkeleton() {
  return <div aria-hidden="true" className="animate-pulse overflow-hidden rounded-[1.65rem] border border-border/80 bg-card"><div className="aspect-[1.65/1] bg-secondary" /><div className="space-y-3 p-6"><div className="h-3 w-28 rounded bg-secondary" /><div className="h-7 w-48 rounded bg-secondary" /><div className="h-3 w-36 rounded bg-secondary" /><div className="mt-5 h-10 rounded-full bg-secondary" /></div></div>;
}

function SummaryCard({ label, count, active, onClick }: { label: string; count: number; active?: boolean; onClick?: () => void }) {
  const className = `w-full rounded-2xl border p-5 text-left shadow-soft transition ${active ? "border-primary/45 bg-primary/5" : "border-border/80 bg-card hover:border-primary/25 hover:bg-card/90"}`;
  const body = <><p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</p><p className="mt-2 font-heading text-3xl tabular-nums">{count.toLocaleString()}</p></>;
  return onClick ? <button type="button" aria-pressed={active} onClick={onClick} className={className}>{body}</button> : <div className={className}>{body}</div>;
}

export function InvitationsDashboard() {
  const router = useRouter();
  const [result, setResult] = useState<InvitationListResult | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOrder>("recent");
  const [page, setPage] = useState(1);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [deleteTarget, setDeleteTarget] = useState<InvitationListItem | null>(null);
  const [insightsInvitation, setInsightsInvitation] = useState<InvitationListItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadInvitations = useCallback(() => setRefreshVersion((value) => value + 1), []);
  const queryKey = JSON.stringify([search, status, sort, page, refreshVersion]);
  const loading = loadedQueryKey !== queryKey;

  useEffect(() => {
    const controller = new AbortController();
    void getInvitationDrafts({ q: search, status, sort, page, limit: 9 }, controller.signal)
      .then((data) => {
        setError("");
        setResult(data);
        if (data.pagination.pages > 0 && page > data.pagination.pages) setPage(data.pagination.pages);
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Your invitations could not be loaded.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedQueryKey(queryKey); });
    return () => controller.abort();
  }, [loadInvitations, page, queryKey, refreshVersion, search, sort, status]);

  async function handleDuplicate(invitation: InvitationListItem) {
    setBusyAction({ id: invitation.id, kind: "duplicate" });
    setError("");
    try {
      const duplicate = await duplicateInvitationDraft(invitation.id);
      setNotice("A new draft copy is ready to edit.");
      const query = new URLSearchParams({ templateId: duplicate.templateId, draftId: duplicate.id });
      router.push(`/builder/new?${query.toString()}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This invitation could not be duplicated.");
    } finally { setBusyAction(null); }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const invitation = deleteTarget;
    setBusyAction({ id: invitation.id, kind: "delete" });
    setError("");
    try {
      await deleteInvitationDraft(invitation.id);
      setDeleteTarget(null);
      setNotice("Invitation deleted.");
      loadInvitations();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This invitation could not be deleted.");
    } finally { setBusyAction(null); }
  }

  const summary = result?.summary;
  const invitations = result?.invitations ?? [];
  const pagination = result?.pagination;
  const noInvitationsYet = Boolean(summary && summary.total === 0 && status === "all" && !search);

  return <div className="space-y-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="font-heading text-3xl sm:text-4xl">My invitations</h2><p className="mt-2 text-sm text-muted-foreground">Manage drafts, review designs, and keep each celebration up to date.</p></div><Link href="/templates" className="inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-soft transition hover:brightness-110"><Plus aria-hidden="true" className="size-4" /> Create invitation</Link></div>

    {summary && <div className="grid gap-3 sm:grid-cols-3"><SummaryCard label="All invitations" count={summary.total} active={status === "all"} onClick={() => { setStatus("all"); setPage(1); }} /><SummaryCard label="Drafts" count={summary.drafts} active={status === "draft"} onClick={() => { setStatus("draft"); setPage(1); }} /><SummaryCard label="Published" count={summary.published} active={status === "published"} onClick={() => { setStatus("published"); setPage(1); }} /></div>}

    <section aria-label="Invitation collection" className="rounded-[2rem] border border-border/70 bg-card/50 p-4 shadow-soft sm:p-6">
      <div className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <label className="relative block"><span className="sr-only">Search invitations</span><Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={searchInput} onChange={(event) => setSearchInput(event.currentTarget.value)} placeholder="Search by couple or template name" className="h-12 rounded-full pl-10" /></label>
        <label className="flex h-12 items-center gap-2 rounded-full border border-input bg-card/70 px-4 text-xs text-muted-foreground"><span className="shrink-0">Sort</span><select aria-label="Sort invitations" value={sort} onChange={(event) => { setSort(event.currentTarget.value as SortOrder); setPage(1); }} className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"><option value="recent">Recently updated</option><option value="oldest">Oldest created</option><option value="names">Couple names</option></select></label>
      </div>

      {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"><span className="inline-flex items-start gap-2"><AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}</span><button type="button" onClick={loadInvitations} className="rounded-full border border-destructive/25 px-3 py-1.5 text-xs font-medium hover:bg-destructive/5">Try again</button></div>}
      {loading && !result ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((item) => <InvitationCardSkeleton key={item} />)}</div>
        : invitations.length > 0 ? <>
          {loading && <p role="status" className="mb-3 text-xs text-muted-foreground">Refreshing invitations…</p>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{invitations.map((invitation) => <InvitationCard key={invitation.id} invitation={invitation} busyAction={busyAction?.id === invitation.id ? busyAction.kind : null} onDuplicate={(item) => void handleDuplicate(item)} onDelete={setDeleteTarget} onManageGuests={setInsightsInvitation} />)}</div>
          {pagination && pagination.pages > 1 && <nav aria-label="Invitation pages" className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"><p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.pages} · {pagination.total.toLocaleString()} invitations</p><div className="flex gap-2"><button type="button" disabled={!pagination.hasPreviousPage || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-medium disabled:opacity-45"><ArrowLeft aria-hidden="true" className="size-3.5" />Previous</button><button type="button" disabled={!pagination.hasNextPage || loading} onClick={() => setPage((current) => current + 1)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-medium disabled:opacity-45">Next<ArrowRight aria-hidden="true" className="size-3.5" /></button></div></nav>}
        </> : noInvitationsYet ? <div className="rounded-3xl border border-dashed border-border bg-background/70 px-6 py-14 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-brand-botanical"><FileHeart aria-hidden="true" className="size-6" /></span><h3 className="mt-5 font-heading text-2xl">Your first invitation starts here</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Choose a design, add your wedding details, and shape an invitation that feels like you.</p><Link href="/templates" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">Explore templates<ArrowRight aria-hidden="true" className="size-4" /></Link></div>
          : <div className="rounded-3xl border border-dashed border-border bg-background/70 px-6 py-12 text-center"><h3 className="font-heading text-2xl">No invitations match those filters</h3><p className="mt-2 text-sm text-muted-foreground">Try another name or show a different invitation status.</p><button type="button" onClick={() => { setSearchInput(""); setSearch(""); setStatus("all"); setPage(1); }} className="mt-5 rounded-full border border-border px-4 py-2.5 text-sm font-medium hover:bg-secondary">Clear filters</button></div>}
    </section>

    {insightsInvitation && <InvitationGuestsPanel invitationId={insightsInvitation.id} title={insightsInvitation.coupleNames || insightsInvitation.templateName} onClose={() => setInsightsInvitation(null)} />}

    <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open && busyAction?.kind !== "delete") setDeleteTarget(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Delete this invitation?</AlertDialogTitle><AlertDialogDescription>This invitation will be removed from your account. This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel disabled={busyAction?.kind === "delete"}>Keep invitation</AlertDialogCancel><AlertDialogAction disabled={busyAction?.kind === "delete"} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={(event) => { event.preventDefault(); void confirmDelete(); }}>{busyAction?.kind === "delete" ? "Deleting…" : "Delete invitation"}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
