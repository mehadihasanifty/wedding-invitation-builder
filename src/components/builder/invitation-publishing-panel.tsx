"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Globe2, Link2, QrCode, Share2, UsersRound } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { clientEnv } from "@/lib/env";
import { publishInvitation, unpublishInvitation, updateInvitationSlug, updateRsvpSettings } from "@/lib/invitation-api";

type PublishState = { status: "draft" | "published"; publicSlug?: string; rsvpEnabled: boolean; moderationStatus: "active" | "restricted"; moderationReason?: string | null };

export function InvitationPublishingPanel({ invitationId, title, state, onStateChange, onBeforePublish }: {
  invitationId?: string;
  title: string;
  state: PublishState;
  onStateChange: (state: PublishState) => void;
  onBeforePublish: () => Promise<boolean>;
}) {
  const [slugDraft, setSlugDraft] = useState<string>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const publicUrl = state.publicSlug ? new URL(`/invite/${encodeURIComponent(state.publicSlug)}`, clientEnv.NEXT_PUBLIC_SITE_URL).toString() : "";
  const slugInput = slugDraft ?? state.publicSlug ?? "";

  async function runAction(action: () => Promise<Awaited<ReturnType<typeof publishInvitation>>>) {
    setPending(true);
    setError("");
    setNotice("");
    try {
      const invitation = await action();
      onStateChange({ status: invitation.status, publicSlug: invitation.publicSlug, rsvpEnabled: invitation.rsvpEnabled, moderationStatus: invitation.moderationStatus, moderationReason: invitation.moderationReason });
      setSlugDraft(invitation.publicSlug);
      setNotice(invitation.status === "published" ? "Your invitation is live." : "Your invitation is now private. Its URL is reserved for you.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This publishing action could not be completed.");
    } finally {
      setPending(false);
    }
  }

  async function toggleRsvp() {
    if (!invitationId) return;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const result = await updateRsvpSettings(invitationId, !state.rsvpEnabled);
      onStateChange({ ...state, rsvpEnabled: result.enabled });
      setNotice(result.enabled ? "RSVP is enabled. Guests can respond after the invitation is published." : "RSVP is disabled. Existing responses remain available to you.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The RSVP setting could not be saved.");
    } finally { setPending(false); }
  }

  async function copyLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice("Public link copied to clipboard.");
      setError("");
    } catch {
      setError("Clipboard access was unavailable. Select and copy the link from the field.");
    }
  }

  const slugChanged = slugInput.trim() !== (state.publicSlug ?? "");
  const slugValid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slugInput.trim()) && slugInput.trim().length <= 80;

  return <section aria-labelledby="publishing-title" className="mt-8 rounded-[1.8rem] border border-border bg-card/90 p-5 shadow-soft sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs uppercase tracking-[0.18em] text-brand-botanical">SHARING</p><h2 id="publishing-title" className="mt-2 font-heading text-2xl">Publish your invitation</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Only a published invitation can be viewed by guests. You can take it offline at any time.</p></div>
      <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${state.status === "published" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-border bg-background text-muted-foreground"}`}><Globe2 aria-hidden="true" className="size-3.5" />{state.status === "published" ? "Published" : "Private draft"}</span>
    </div>
    {!invitationId && <p className="mt-5 rounded-xl bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">Save this draft once to enable publishing.</p>}
    {state.moderationStatus === "restricted" && <p role="alert" className="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm leading-6 text-destructive">An administrator has restricted public access to this invitation. {state.moderationReason ? `Reason: ${state.moderationReason}. ` : ""}You can continue editing it, but cannot publish it while the restriction is active. Contact support if you believe this is a mistake.</p>}
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-background/70 p-4">
      <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-brand-botanical"><UsersRound aria-hidden="true" className="size-4" /></span><div><p className="text-sm font-medium">Guest RSVP</p><p className="mt-1 max-w-lg text-xs leading-5 text-muted-foreground">Collect each guest’s name, attendance choice, party size, and an optional note. Guest responses stay private to you.</p></div></div>
      <button type="button" role="switch" aria-checked={state.rsvpEnabled} aria-label="Enable guest RSVP" disabled={!invitationId || pending} onClick={() => void toggleRsvp()} className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${state.rsvpEnabled ? "bg-primary" : "bg-muted"}`}><span className={`size-5 rounded-full bg-white shadow transition-transform ${state.rsvpEnabled ? "translate-x-6" : "translate-x-1"}`} /></button>
    </div>
    {invitationId && state.status === "draft" && <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <label className="block"><span className="mb-2 block text-xs font-medium">Optional public URL slug</span><span className="flex min-h-12 items-center rounded-full border border-input bg-background px-4 text-sm"><span className="shrink-0 text-muted-foreground">/invite/</span><input aria-label="Choose a public URL slug" value={slugInput} onChange={(event) => setSlugDraft(event.currentTarget.value.toLowerCase())} placeholder="avery-and-jordan" maxLength={80} className="min-w-0 flex-1 bg-transparent px-2 outline-none placeholder:text-muted-foreground/60" /></span></label>
      <button type="button" disabled={pending || state.moderationStatus === "restricted" || (slugInput.trim().length > 0 && !slugValid)} onClick={() => void runAction(async () => { if (!await onBeforePublish()) throw new Error("Save the latest draft changes and retry publishing."); return publishInvitation(invitationId, slugInput.trim() ? { slug: slugInput.trim() } : {}); })} className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-soft transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"><Globe2 aria-hidden="true" className="size-4" />{pending ? "Publishing…" : "Publish invitation"}</button>
      <p className="text-xs text-muted-foreground sm:col-span-2">Leave blank to generate a readable link from your names. Use lowercase letters, numbers, and hyphens.</p>
    </div>}
    {invitationId && state.status === "published" && <div className="mt-5 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row"><label className="min-w-0 flex-1"><span className="mb-2 block text-xs font-medium">Public invitation URL</span><span className="flex min-h-12 items-center rounded-full border border-input bg-background px-4"><Link2 aria-hidden="true" className="mr-2 size-4 shrink-0 text-muted-foreground" /><input aria-label="Public invitation link" readOnly value={publicUrl} className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></span></label><div className="flex items-end gap-2"><button type="button" onClick={() => void copyLink()} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition hover:bg-secondary"><Copy aria-hidden="true" className="size-4" />Copy link</button><Link href={publicUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition hover:bg-secondary"><ExternalLink aria-hidden="true" className="size-4" />Open</Link></div></div>
      <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
        <div className="rounded-2xl border border-border/80 bg-background/75 p-4"><label className="block"><span className="mb-2 block text-xs font-medium">Change public URL</span><span className="flex min-h-11 items-center rounded-full border border-input bg-card px-4 text-sm"><span className="shrink-0 text-muted-foreground">/invite/</span><input aria-label="Edit public URL slug" value={slugInput} onChange={(event) => setSlugDraft(event.currentTarget.value.toLowerCase())} maxLength={80} className="min-w-0 flex-1 bg-transparent px-2 outline-none" /></span></label>{slugChanged && <button type="button" disabled={pending || !slugValid} onClick={() => void runAction(() => updateInvitationSlug(invitationId, slugInput.trim()))} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-primary/30 px-4 text-xs font-medium text-primary hover:bg-primary/5 disabled:opacity-50"><Check aria-hidden="true" className="size-3.5" />{pending ? "Updating…" : "Save new URL"}</button>}<a href={`https://wa.me/?text=${encodeURIComponent(`${title}: ${publicUrl}`)}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-medium hover:bg-secondary"><Share2 aria-hidden="true" className="size-3.5" />Share on WhatsApp</a></div>
        <div className="flex items-center gap-4 rounded-2xl border border-border/80 bg-background/75 p-4"><QRCodeSVG value={publicUrl} size={112} level="H" includeMargin aria-label={`QR code for ${title}`} /><div><p className="inline-flex items-center gap-2 font-medium"><QrCode aria-hidden="true" className="size-4" />Guest QR code</p><p className="mt-1 max-w-40 text-xs leading-5 text-muted-foreground">Scan to open your published invitation.</p></div></div>
      </div>
      <button type="button" disabled={pending} onClick={() => void runAction(() => unpublishInvitation(invitationId))} className="min-h-10 rounded-full border border-destructive/25 px-4 text-xs font-medium text-destructive transition hover:bg-destructive/5 disabled:opacity-50">{pending ? "Updating…" : "Unpublish invitation"}</button>
    </div>}
    {notice && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
    {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
  </section>;
}
