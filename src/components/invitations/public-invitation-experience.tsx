"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Heart, Share2 } from "lucide-react";
import { InvitationExperience } from "@/components/invitations/invitation-experience";
import { TemplateInvitationRenderer } from "@/components/invitations/template-renderer";
import { clientEnv } from "@/lib/env";
import Link from "next/link";
import { hasInvitationAnalyticsOptOut } from "@/lib/invitation-analytics-preference";
import type { PublicInvitation } from "@/lib/invitation-api";
import { recordInvitationView, submitPublicRsvp } from "@/lib/invitation-api";

export function PublicInvitationExperience({ invitation }: { invitation: PublicInvitation }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [response, setResponse] = useState<"attending" | "declined">("attending");
  const [attendeeCount, setAttendeeCount] = useState(1);
  const [guestMessage, setGuestMessage] = useState("");
  const [rsvpPending, setRsvpPending] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const publicUrl = new URL(`/invite/${encodeURIComponent(invitation.slug)}`, clientEnv.NEXT_PUBLIC_SITE_URL).toString();

  useEffect(() => {
    if (hasInvitationAnalyticsOptOut()) return;
    const sentKey = `everafter:view-sent:${invitation.slug}`;
    if (sessionStorage.getItem(sentKey)) return;
    const visitorKey = "everafter:anonymous-session";
    let visitorId = sessionStorage.getItem(visitorKey);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      sessionStorage.setItem(visitorKey, visitorId);
    }
    sessionStorage.setItem(sentKey, "1");
    void recordInvitationView(invitation.slug, visitorId);
  }, [invitation.slug]);

  async function handleRsvpSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRsvpPending(true);
    setRsvpError("");
    try {
      await submitPublicRsvp(invitation.slug, {
        guestName,
        response,
        attendeeCount: response === "attending" ? attendeeCount : 0,
        message: guestMessage,
      });
      setRsvpSubmitted(true);
    } catch (cause) {
      setRsvpError(cause instanceof Error ? cause.message : "Your response could not be submitted. Please try again.");
    } finally {
      setRsvpPending(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setCopyFailed(false);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyFailed(true);
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${invitation.title}: ${publicUrl}`)}`;
  return <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,var(--brand-ivory),transparent_55%),linear-gradient(180deg,var(--brand-parchment),var(--brand-ivory))] px-page py-8 text-foreground sm:py-12">
    <div className="mx-auto max-w-7xl">
      <header className="mx-auto mb-8 max-w-3xl text-center sm:mb-10"><span className="mx-auto grid size-12 place-items-center rounded-full border border-brand-rose-gold/30 bg-card/80 text-brand-rose-gold shadow-soft"><Heart aria-hidden="true" className="size-5" /></span><p className="mt-4 text-[0.65rem] uppercase tracking-[0.25em] text-brand-botanical">A celebration to share</p><h1 className="mt-2 font-heading text-3xl sm:text-4xl">{invitation.title}</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Open the invitation and explore the wedding details.</p></header>
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8">
        <InvitationExperience title={invitation.title} className="max-w-5xl"><TemplateInvitationRenderer definition={invitation.templateSnapshot.renderDefinition} data={invitation.data} title={invitation.templateSnapshot.templateName} artworkUrl={invitation.data.gallery.coverImage?.url || invitation.artworkUrl || undefined} mode="screen" /></InvitationExperience>
        <aside aria-label="Share this invitation" className="rounded-[1.75rem] border border-border/80 bg-card/85 p-5 shadow-soft backdrop-blur-sm lg:sticky lg:top-8">
          <h2 className="font-heading text-2xl">Share the joy</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Send this invitation to the people who make your celebration special.</p>
          <div className="mt-5 flex justify-center rounded-2xl border border-border/80 bg-white p-4"><QRCodeSVG value={publicUrl} size={176} level="H" includeMargin aria-label={`QR code for ${invitation.title}`} /></div>
          <button type="button" onClick={() => void copyLink()} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:brightness-110">{copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}{copied ? "Link copied" : "Copy invitation link"}</button>
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition hover:bg-secondary"><Share2 aria-hidden="true" className="size-4" />Share with WhatsApp</a>
          {copyFailed && <p role="alert" className="mt-3 text-xs leading-5 text-destructive">Clipboard access is unavailable. You can share this page using your browser’s address bar.</p>}
          <p className="mt-5 text-center text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">Made with care on Everafter</p>
          <Link href="/cookies#analytics-settings" className="mt-3 block text-center text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">Privacy and view-count settings</Link>
        </aside>
      </div>
      {invitation.rsvpEnabled && <section aria-labelledby="guest-rsvp-title" className="mx-auto mt-10 max-w-3xl rounded-[2rem] border border-border/80 bg-card/90 p-6 shadow-soft sm:p-9">
        <p className="text-center text-xs uppercase tracking-[0.2em] text-brand-botanical">Kindly reply</p><h2 id="guest-rsvp-title" className="mt-2 text-center font-heading text-3xl">Will you join us?</h2><p className="mx-auto mt-2 max-w-xl text-center text-sm leading-6 text-muted-foreground">Please let us know if you can celebrate with us.</p>
        {rsvpSubmitted ? <div role="status" className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-6 text-center text-emerald-900"><p className="font-heading text-2xl">Thank you for replying.</p><p className="mt-2 text-sm">Your response has been sent to the couple.</p></div> : <form onSubmit={(event) => void handleRsvpSubmit(event)} className="mx-auto mt-7 max-w-xl space-y-5">
          <label className="block text-sm font-medium">Your name<input required minLength={1} maxLength={100} autoComplete="name" value={guestName} onChange={(event) => setGuestName(event.currentTarget.value)} className="mt-2 min-h-12 w-full rounded-xl border border-input bg-background px-4 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
          <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Your reply<select value={response} onChange={(event) => { const next = event.currentTarget.value as "attending" | "declined"; setResponse(next); if (next === "declined") setAttendeeCount(0); else setAttendeeCount(1); }} className="mt-2 min-h-12 w-full rounded-xl border border-input bg-background px-4 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="attending">Joyfully accepts</option><option value="declined">Regretfully declines</option></select></label>
            <label className="block text-sm font-medium">Number attending<input type="number" min={response === "attending" ? 1 : 0} max={10} required disabled={response === "declined"} value={response === "declined" ? 0 : attendeeCount} onChange={(event) => setAttendeeCount(Number(event.currentTarget.value))} className="mt-2 min-h-12 w-full rounded-xl border border-input bg-background px-4 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" /></label></div>
          <label className="block text-sm font-medium">A note for the couple <span className="font-normal text-muted-foreground">(optional)</span><textarea maxLength={500} rows={3} value={guestMessage} onChange={(event) => setGuestMessage(event.currentTarget.value)} className="mt-2 w-full resize-y rounded-xl border border-input bg-background px-4 py-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
          {rsvpError && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{rsvpError}</p>}
          <button type="submit" disabled={rsvpPending || !guestName.trim() || (response === "attending" && (!Number.isInteger(attendeeCount) || attendeeCount < 1 || attendeeCount > 10))} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">{rsvpPending ? "Sending your reply…" : "Send RSVP"}</button>
        </form>}
      </section>}
    </div>
  </main>;
}
