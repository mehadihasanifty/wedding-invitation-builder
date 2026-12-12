import Image from "next/image";
import Link from "next/link";
import { Copy, Eye, FilePenLine, Heart, Trash2, UsersRound } from "lucide-react";
import type { InvitationListItem } from "@/lib/invitation-api";

function builderHref(invitation: InvitationListItem, preview = false) {
  const query = new URLSearchParams({ templateId: invitation.templateId, draftId: invitation.id, ...(preview ? { preview: "true" } : {}) });
  return `/builder/new?${query.toString()}`;
}

function formattedUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Update time unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function InvitationCard({ invitation, busyAction, onDuplicate, onDelete, onManageGuests }: {
  invitation: InvitationListItem;
  busyAction: "duplicate" | "delete" | null;
  onDuplicate: (invitation: InvitationListItem) => void;
  onDelete: (invitation: InvitationListItem) => void;
  onManageGuests: (invitation: InvitationListItem) => void;
}) {
  return <article className="group overflow-hidden rounded-[1.65rem] border border-border/80 bg-card shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-elegant motion-reduce:transition-none">
    <div className="relative aspect-[1.65/1] overflow-hidden bg-[linear-gradient(135deg,var(--brand-parchment),var(--brand-ivory),var(--brand-rose))]">
      {invitation.previewImageUrl
        ? <Image src={invitation.previewImageUrl} alt={`${invitation.templateName} invitation design`} fill sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 30vw" className="object-cover transition duration-700 group-hover:scale-[1.025] motion-reduce:transition-none" />
        : <div className="grid size-full place-items-center text-brand-rose-gold"><Heart aria-hidden="true" className="size-12 opacity-60" /></div>}
      <span className={`absolute left-4 top-4 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur ${invitation.status === "published" ? "border-emerald-200 bg-emerald-50/95 text-emerald-800" : "border-white/80 bg-white/95 text-foreground"}`}>{invitation.status === "published" ? "Published" : "Draft"}</span>
      {invitation.moderationStatus === "restricted" && <span className="absolute right-4 top-4 rounded-full border border-destructive/20 bg-white/95 px-3 py-1.5 text-xs font-medium text-destructive shadow-sm">Restricted</span>}
    </div>
    <div className="p-5 sm:p-6">
      <p className="text-xs uppercase tracking-[0.15em] text-brand-botanical">{invitation.templateName}</p>
      <h2 className="mt-2 min-h-8 font-heading text-2xl leading-tight">{invitation.coupleNames || "Untitled celebration"}</h2>
      {invitation.moderationStatus === "restricted" && <p role="status" className="mt-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs leading-5 text-destructive">Public access is paused by an administrator.{invitation.moderationReason ? ` Reason: ${invitation.moderationReason}` : ""}</p>}
      <p className="mt-2 text-xs text-muted-foreground">Last updated {formattedUpdatedAt(invitation.updatedAt)}</p>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-border/80 pt-4">
        <Link href={builderHref(invitation)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground transition hover:brightness-110"><FilePenLine aria-hidden="true" className="size-3.5" /> Edit</Link>
        <Link href={builderHref(invitation, true)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-medium transition hover:bg-secondary"><Eye aria-hidden="true" className="size-3.5" /> Preview</Link>
        <button type="button" onClick={() => onManageGuests(invitation)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-medium transition hover:bg-secondary"><UsersRound aria-hidden="true" className="size-3.5" /> Guests & insights</button>
        <button type="button" onClick={() => onDuplicate(invitation)} disabled={busyAction !== null} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-medium transition hover:bg-secondary disabled:cursor-wait disabled:opacity-50"><Copy aria-hidden="true" className="size-3.5" />{busyAction === "duplicate" ? "Copying…" : "Duplicate"}</button>
        <button type="button" onClick={() => onDelete(invitation)} disabled={busyAction !== null} aria-label={`Delete ${invitation.coupleNames || "untitled invitation"}`} className="ml-auto inline-flex size-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-destructive/5 hover:text-destructive disabled:opacity-50"><Trash2 aria-hidden="true" className="size-4" /></button>
      </div>
    </div>
  </article>;
}
