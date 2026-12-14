"use client";

import { useEffect, useState } from "react";
import { Search, ShieldCheck, UsersRound, FileHeart, Eye, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { createAdminTemplate, getAdminDeletionRequests, getAdminInvitations, getAdminOverview, getAdminSupportTickets, getAdminTemplates, getAdminUsers, processAdminDeletionRequest, restoreAdminUser, setAdminInvitationModeration, setAdminTemplateStatus, suspendAdminUser, updateAdminSupportTicket, updateAdminTemplate, type AdminDeletionRequest, type AdminInvitation, type AdminOverview, type AdminPage, type AdminSupportTicket, type AdminTemplate, type AdminTemplateCreateInput, type AdminUser } from "@/lib/admin-api";

type Section = "overview" | "users" | "templates" | "invitations" | "deletions" | "support";
const formatCount = (count: number) => new Intl.NumberFormat().format(count);

export function AdminDashboard({ initialOverview }: { initialOverview: AdminOverview | null }) {
  const [overview, setOverview] = useState(initialOverview);
  const [section, setSection] = useState<Section>("overview");
  const [users, setUsers] = useState<AdminPage<AdminUser> | null>(null);
  const [templates, setTemplates] = useState<AdminPage<AdminTemplate> | null>(null);
  const [invitations, setInvitations] = useState<AdminPage<AdminInvitation> | null>(null);
  const [deletionRequests, setDeletionRequests] = useState<AdminDeletionRequest[] | null>(null);
  const [supportTickets, setSupportTickets] = useState<AdminPage<AdminSupportTicket> | null>(null);
  const [supportStatus, setSupportStatus] = useState<AdminSupportTicket["status"] | "all">("all");
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketStatuses, setTicketStatuses] = useState<Record<string, AdminSupportTicket["status"]>>({});
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loadedKey, setLoadedKey] = useState(initialOverview ? "overview::1" : "");
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [templateForm, setTemplateForm] = useState({ name: "", slug: "", description: "", category: "ceremony", styles: "classic", colors: "#f8f3eb, #8b5e4a", previewImageUrl: "", tags: "" });
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editingTemplateForm, setEditingTemplateForm] = useState({ name: "", slug: "", description: "", category: "ceremony", styles: "", colors: "", previewImageUrl: "", tags: "" });

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (section === "overview" && overview) return;
    const controller = new AbortController();
    const requestKey = `${section}:${search}:${page}${section === "support" ? `:${supportStatus}` : ""}`;
    const load = section === "deletions" ? getAdminDeletionRequests(controller.signal).then(setDeletionRequests)
      : section === "users" ? getAdminUsers({ q: search, page }, controller.signal).then(setUsers)
      : section === "templates" ? getAdminTemplates({ q: search, page }, controller.signal).then(setTemplates)
        : section === "invitations" ? getAdminInvitations({ q: search, page }, controller.signal).then(setInvitations)
          : section === "support" ? getAdminSupportTickets({ q: search, page, status: supportStatus }, controller.signal).then(setSupportTickets)
        : getAdminOverview(controller.signal).then(setOverview);
    void load.catch((cause: unknown) => { if (!(cause instanceof Error && cause.name === "AbortError")) setError(cause instanceof Error ? cause.message : "Administrator data could not be loaded."); })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [overview, page, search, section, supportStatus]);

  async function saveSupportTicket(ticket: AdminSupportTicket) {
    setBusyId(ticket.id); setError(""); setNotice("");
    const response = ticketReplies[ticket.id]?.trim();
    try {
      await updateAdminSupportTicket(ticket.id, { status: ticketStatuses[ticket.id] ?? ticket.status, ...(response ? { response } : {}) });
      setNotice("Support request updated.");
      setSupportTickets(await getAdminSupportTickets({ q: search, page, status: supportStatus }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The support request could not be updated."); }
    finally { setBusyId(null); }
  }

  async function changeUserStatus(user: AdminUser) {
    setBusyId(user.id); setError(""); setNotice("");
    try {
      if (user.banned) await restoreAdminUser(user.id);
      else {
        const cleanReason = reason.trim();
        if (cleanReason.length < 3) { setError("Enter a moderation reason with at least 3 characters."); return; }
        await suspendAdminUser(user.id, cleanReason);
      }
      setReasonFor(null); setReason("");
      setNotice(user.banned ? "User access restored." : "User suspended and active sessions revoked.");
      setUsers(await getAdminUsers({ q: search, page }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The user status could not be changed."); }
    finally { setBusyId(null); }
  }

  async function changeTemplateStatus(template: AdminTemplate) {
    const status: AdminTemplate["status"] = template.status === "published" ? "draft" : "published";
    setBusyId(template.id); setError(""); setNotice("");
    try {
      await setAdminTemplateStatus(template.id, status);
      setNotice(status === "published" ? "Template published." : "Template unpublished.");
      setTemplates(await getAdminTemplates({ q: search, page }));
      setOverview(await getAdminOverview());
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Template moderation could not be completed."); }
    finally { setBusyId(null); }
  }

  async function changeInvitationModeration(invitation: AdminInvitation) {
    const restricted = invitation.moderationStatus !== "restricted";
    const reasonText = restricted ? window.prompt("Reason for restricting this invitation (at least 3 characters):")?.trim() ?? "" : "";
    if (restricted && reasonText.length < 3) return;
    setBusyId(invitation.id); setError(""); setNotice("");
    try {
      await setAdminInvitationModeration(invitation.id, restricted ? "restricted" : "active", reasonText || undefined);
      setNotice(restricted ? "Invitation restricted from public access." : "Invitation restored to public access if it is published.");
      setInvitations(await getAdminInvitations({ q: search, page }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Invitation moderation could not be completed."); }
    finally { setBusyId(null); }
  }

  async function processDeletionRequest(request: AdminDeletionRequest) {
    const confirmed = window.confirm(`Permanently delete ${request.email ?? request.name} and their account, invitations, RSVP responses, analytics, preferences and uploaded media? This cannot be undone.`);
    if (!confirmed) return;
    setBusyId(request.userId); setError(""); setNotice("");
    try {
      await processAdminDeletionRequest(request.userId);
      setNotice("The requested account and its associated data were deleted.");
      setDeletionRequests(await getAdminDeletionRequests()); setOverview(await getAdminOverview());
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The account deletion request could not be processed."); }
    finally { setBusyId(null); }
  }

  async function createTemplate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusyId("new-template"); setError(""); setNotice("");
    const input: AdminTemplateCreateInput = {
      ...templateForm,
      styles: templateForm.styles.split(",").map((value) => value.trim()).filter(Boolean),
      colors: templateForm.colors.split(",").map((value) => value.trim()).filter(Boolean),
      tags: templateForm.tags.split(",").map((value) => value.trim()).filter(Boolean),
      previewSections: [
        { key: "cover", title: "The invitation", description: "A warm welcome to the celebration." },
        { key: "eventSchedule", title: "The celebration", description: "When and where to join the day." },
        { key: "venue", title: "The venue", description: "Find the place and plan your visit." },
      ],
      designInfo: { layout: "centered", headingFont: "Playfair Display", bodyFont: "Geist", motif: "Refined botanical accents" },
      supportedCustomization: ["copy", "color-palette", "typography", "photos", "section-visibility", "section-order"],
      renderDefinition: {
        schemaVersion: 1, definitionVersion: "1.0.0", rendererKey: "classic-editorial-v1", layout: "centered",
        theme: { colors: { background: "#f8f3eb", surface: "#ffffff", text: "#332c29", accent: "#8b5e4a" }, typography: { headingFont: "Playfair Display", bodyFont: "Geist" }, ornament: "linework" },
        sections: ["cover", "family", "eventSchedule", "venue", "message", "gallery", "music", "additionalDetails"].map((key, order) => ({ key, visible: true, order })),
        customization: ["copy", "color-palette", "typography", "photos", "section-visibility", "section-order"],
      },
    };
    try {
      await createAdminTemplate(input);
      setNotice("Template saved as a draft. Review it in the template list before publishing.");
      setTemplateForm({ name: "", slug: "", description: "", category: "ceremony", styles: "classic", colors: "#f8f3eb, #8b5e4a", previewImageUrl: "", tags: "" });
      setTemplates(await getAdminTemplates({ q: search, page: 1 })); setPage(1);
      setOverview(await getAdminOverview());
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The template could not be created."); }
    finally { setBusyId(null); }
  }

  function beginTemplateEdit(template: AdminTemplate) {
    setEditingTemplateId(template.id);
    setEditingTemplateForm({ name: template.name, slug: template.slug, description: template.description, category: template.category, styles: template.styles.join(", "), colors: template.colors.join(", "), previewImageUrl: template.previewImageUrl, tags: template.tags.join(", ") });
    setError(""); setNotice("");
  }

  async function saveTemplateEdit(event: React.FormEvent<HTMLFormElement>, template: AdminTemplate) {
    event.preventDefault(); setBusyId(template.id); setError(""); setNotice("");
    const input = {
      ...editingTemplateForm,
      styles: editingTemplateForm.styles.split(",").map((value) => value.trim()).filter(Boolean),
      colors: editingTemplateForm.colors.split(",").map((value) => value.trim()).filter(Boolean),
      tags: editingTemplateForm.tags.split(",").map((value) => value.trim()).filter(Boolean),
    };
    try {
      await updateAdminTemplate(template.id, input);
      setNotice("Template changes saved."); setEditingTemplateId(null);
      setTemplates(await getAdminTemplates({ q: search, page }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Template changes could not be saved."); }
    finally { setBusyId(null); }
  }

  const cards = overview ? [
    { title: "Registered users", value: overview.users, icon: UsersRound },
    { title: "Published templates", value: overview.templates.published, detail: `${formatCount(overview.templates.total)} total`, icon: ShieldCheck },
    { title: "Invitations", value: overview.invitations.total, detail: `${formatCount(overview.invitations.published)} published`, icon: FileHeart },
    { title: "Invitation views", value: overview.invitationViews, detail: "Approximate sessions", icon: Eye },
    { title: "RSVP responses", value: overview.guestResponses, icon: UsersRound },
    { title: "Media assets", value: overview.mediaAssets, icon: ImageIcon },
  ] : [];
  const pagination = section === "users" ? users?.pagination : section === "templates" ? templates?.pagination : section === "invitations" ? invitations?.pagination : section === "support" ? supportTickets?.pagination : undefined;
  const currentRequestKey = `${section}:${search}:${page}${section === "support" ? `:${supportStatus}` : ""}`;
  const loading = loadedKey !== currentRequestKey && !(section === "overview" && overview);

  return <div className="space-y-7">
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
      {(["overview", "users", "templates", "invitations", "deletions", "support"] as const).map((tab) => <button key={tab} type="button" role="tab" aria-selected={section === tab} onClick={() => { setSection(tab); setSearchInput(""); setSearch(""); setPage(1); setError(""); }} className={`min-h-11 rounded-full px-5 text-sm font-medium capitalize transition ${section === tab ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-secondary"}`}>{tab === "users" ? "User management" : tab === "templates" ? "Template moderation" : tab === "invitations" ? "Invitation moderation" : tab === "deletions" ? "Deletion requests" : tab === "support" ? "Support inbox" : "Overview"}</button>)}
    </div>

    {error && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}

    {section === "overview" && (overview ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(({ title, value, detail, icon: Icon }) => <article key={title} className="rounded-3xl border border-border/70 bg-card p-6 shadow-soft"><span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><Icon aria-hidden="true" className="size-5" /></span><p className="mt-5 text-sm text-muted-foreground">{title}</p><p className="mt-1 font-heading text-3xl tabular-nums">{formatCount(value)}</p>{detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}</article>)}</div> : <LoadingState />)}

    {section === "deletions" && <section aria-label="Account deletion requests" className="rounded-3xl border border-border/70 bg-card p-4 shadow-soft sm:p-6"><h2 className="text-lg font-medium">Account deletion requests</h2><p className="mt-1 text-sm text-muted-foreground">Requests are initiated by account holders. Processing removes their invitations, RSVP records, view analytics, preferences, and owned uploaded media. A process interrupted for 30 minutes becomes retryable.</p>{loading && <div className="mt-5"><LoadingState /></div>}{!loading && <div className="mt-5 space-y-3">{deletionRequests?.map((request) => <article key={request.userId} className="grid gap-3 rounded-2xl border border-border/70 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><h3 className="truncate font-medium">{request.name}</h3><p className="truncate text-sm text-muted-foreground">{request.email ?? "Account record unavailable"}</p><p className="mt-1 text-xs text-muted-foreground">{request.status} · Requested {new Date(request.requestedAt).toLocaleString()}</p></div><button type="button" disabled={busyId === request.userId || request.status === "processing"} onClick={() => void processDeletionRequest(request)} className="min-h-10 rounded-full border border-destructive/30 px-4 text-xs font-medium text-destructive hover:bg-destructive/5 disabled:opacity-50">{request.status === "processing" ? "Processing; retry becomes available after 30 minutes" : busyId === request.userId ? "Deleting…" : "Delete account and data"}</button></article>)}{deletionRequests?.length === 0 && <EmptyState label="No account deletion requests are waiting for review." />}</div>}</section>}

    {section === "support" && <section aria-label="Support inbox" className="rounded-3xl border border-border/70 bg-card p-4 shadow-soft sm:p-6"><h2 className="text-lg font-medium">Support inbox</h2><p className="mt-1 text-sm text-muted-foreground">Support requests are private to this administrator workspace. Replies are emailed when the configured email provider is available.</p><div className="mt-5 flex flex-col gap-3 sm:flex-row"><label className="relative block max-w-lg flex-1"><span className="sr-only">Search support requests</span><Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={searchInput} onChange={(event) => setSearchInput(event.currentTarget.value)} placeholder="Search name, email, or subject" className="h-11 rounded-full pl-10" /></label><label className="text-xs font-medium">Filter by status<select value={supportStatus} onChange={(event) => { setSupportStatus(event.currentTarget.value as AdminSupportTicket["status"] | "all"); setPage(1); }} className="mt-1 h-11 w-full rounded-full border border-input bg-background px-4 text-sm sm:w-48"><option value="all">All statuses</option><option value="open">Open</option><option value="in-progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label></div>{loading && <div className="mt-5"><LoadingState /></div>}{!loading && <div className="mt-5 space-y-4">{supportTickets?.items.map((ticket) => <article key={ticket.id} className="rounded-2xl border border-border/70 p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{ticket.category} · {ticket.status} · {new Date(ticket.createdAt).toLocaleString()}</p><h3 className="mt-1 font-medium">{ticket.subject}</h3><p className="mt-1 text-sm text-muted-foreground">{ticket.name} · <a className="underline underline-offset-2" href={`mailto:${ticket.email}`}>{ticket.email}</a></p></div><p className="text-xs text-muted-foreground">Ref {ticket.id}</p></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6">{ticket.message}</p><form className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-end" onSubmit={(event) => { event.preventDefault(); void saveSupportTicket(ticket); }}><label className="text-xs font-medium">Status<select value={ticketStatuses[ticket.id] ?? ticket.status} onChange={(event) => { const status = event.currentTarget.value as AdminSupportTicket["status"]; setTicketStatuses((current) => ({ ...current, [ticket.id]: status })); }} className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="open">Open</option><option value="in-progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label><label className="text-xs font-medium">Reply<textarea value={ticketReplies[ticket.id] ?? ticket.adminResponse ?? ""} onChange={(event) => { const response = event.currentTarget.value; setTicketReplies((current) => ({ ...current, [ticket.id]: response })); }} minLength={10} maxLength={5000} rows={3} placeholder="Write a helpful reply" className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm" /></label><button type="submit" disabled={busyId === ticket.id} className="min-h-10 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground disabled:opacity-50">{busyId === ticket.id ? "Saving…" : "Save changes"}</button></form></article>)}{supportTickets?.items.length === 0 && <EmptyState label="No support requests match these filters." />}</div>}</section>}

    {section !== "overview" && section !== "deletions" && section !== "support" && <section aria-label={section === "users" ? "Platform users" : section === "templates" ? "Platform templates" : "Platform invitations"} className="rounded-3xl border border-border/70 bg-card p-4 shadow-soft sm:p-6">
      <label className="relative mb-5 block max-w-lg"><span className="sr-only">Search {section}</span><Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={searchInput} onChange={(event) => setSearchInput(event.currentTarget.value)} placeholder={section === "users" ? "Search users by email" : section === "templates" ? "Search templates by name or slug" : "Search couple, slug, template or owner ID"} className="h-11 rounded-full pl-10" /></label>
      {loading && <LoadingState />}
      {!loading && section === "users" && <div className="space-y-3">{users?.items.map((user) => <article key={user.id} className="grid gap-3 rounded-2xl border border-border/70 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><h2 className="truncate font-medium">{user.name}</h2><p className="truncate text-sm text-muted-foreground">{user.email}</p><p className="mt-1 text-xs text-muted-foreground">{user.role} · Joined {new Date(user.createdAt).toLocaleDateString()}</p>{user.banned && <p className="mt-1 text-xs text-destructive">Suspended{user.banReason ? `: ${user.banReason}` : ""}</p>}</div><div className="flex flex-wrap items-center gap-2">{!user.banned && reasonFor !== user.id && <button type="button" onClick={() => { setReasonFor(user.id); setReason(""); }} className="min-h-10 rounded-full border border-destructive/30 px-4 text-xs font-medium text-destructive hover:bg-destructive/5">Suspend user</button>}{user.banned && <button type="button" disabled={busyId === user.id} onClick={() => void changeUserStatus(user)} className="min-h-10 rounded-full border border-border px-4 text-xs font-medium hover:bg-secondary disabled:opacity-50">{busyId === user.id ? "Restoring…" : "Restore access"}</button>}</div>{reasonFor === user.id && <form className="flex flex-col gap-2 sm:col-span-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); void changeUserStatus(user); }}><label className="sr-only" htmlFor={`reason-${user.id}`}>Reason for suspending {user.name}</label><Input id={`reason-${user.id}`} value={reason} onChange={(event) => setReason(event.currentTarget.value)} minLength={3} maxLength={240} required placeholder="Moderation reason" className="h-10 rounded-full" /><button type="submit" disabled={busyId === user.id} className="min-h-10 rounded-full bg-destructive px-4 text-xs font-medium text-destructive-foreground disabled:opacity-50">{busyId === user.id ? "Suspending…" : "Confirm suspension"}</button><button type="button" onClick={() => setReasonFor(null)} className="min-h-10 rounded-full border border-border px-4 text-xs">Cancel</button></form>}</article>)}{users?.items.length === 0 && <EmptyState label="No users found." />}</div>}
      {!loading && section === "invitations" && <div className="space-y-3">{invitations?.items.map((invitation) => <article key={invitation.id} className="grid gap-3 rounded-2xl border border-border/70 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><h2 className="truncate font-medium">{invitation.names}</h2><p className="truncate text-sm text-muted-foreground">{invitation.templateName} · {invitation.status}{invitation.publicSlug ? ` · /invite/${invitation.publicSlug}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">Owner: {invitation.ownerId} · Updated {invitation.updatedAt ? new Date(invitation.updatedAt).toLocaleDateString() : "unknown"}</p>{invitation.moderationStatus === "restricted" && <p className="mt-1 text-xs text-destructive">Restricted: {invitation.moderationReason || "No reason recorded"}</p>}</div><button type="button" disabled={busyId === invitation.id} onClick={() => void changeInvitationModeration(invitation)} className={`min-h-10 rounded-full border px-4 text-xs font-medium disabled:opacity-50 ${invitation.moderationStatus === "restricted" ? "border-border hover:bg-secondary" : "border-destructive/30 text-destructive hover:bg-destructive/5"}`}>{busyId === invitation.id ? "Saving…" : invitation.moderationStatus === "restricted" ? "Restore public access" : "Restrict public access"}</button></article>)}{invitations?.items.length === 0 && <EmptyState label="No invitations found." />}</div>}
      {!loading && section === "templates" && <div className="space-y-3">
        <details className="rounded-2xl border border-border/70 bg-background p-4"><summary className="min-h-10 cursor-pointer py-2 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Create a template draft</summary><form onSubmit={(event) => void createTemplate(event)} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">Template name<Input required maxLength={100} value={templateForm.name} onChange={(event) => setTemplateForm({ ...templateForm, name: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Slug<Input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={templateForm.slug} onChange={(event) => setTemplateForm({ ...templateForm, slug: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label>
          <label className="text-xs font-medium sm:col-span-2">Description<Input required maxLength={500} value={templateForm.description} onChange={(event) => setTemplateForm({ ...templateForm, description: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Category<select value={templateForm.category} onChange={(event) => setTemplateForm({ ...templateForm, category: event.currentTarget.value })} className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="ceremony">Ceremony</option><option value="reception">Reception</option><option value="save-the-date">Save the date</option><option value="wedding-weekend">Wedding weekend</option><option value="elopement">Elopement</option></select></label>
          <label className="text-xs font-medium">Styles (comma separated)<Input required value={templateForm.styles} onChange={(event) => setTemplateForm({ ...templateForm, styles: event.currentTarget.value })} placeholder="classic, botanical" className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Hex colors (comma separated)<Input required value={templateForm.colors} onChange={(event) => setTemplateForm({ ...templateForm, colors: event.currentTarget.value })} placeholder="#f8f3eb, #8b5e4a" className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Tags (comma separated)<Input value={templateForm.tags} onChange={(event) => setTemplateForm({ ...templateForm, tags: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label>
          <label className="text-xs font-medium sm:col-span-2">Cloudinary preview image URL<Input type="url" required value={templateForm.previewImageUrl} onChange={(event) => setTemplateForm({ ...templateForm, previewImageUrl: event.currentTarget.value })} placeholder="https://res.cloudinary.com/..." className="mt-1 h-10 rounded-xl" /></label><div className="sm:col-span-2"><button type="submit" disabled={busyId === "new-template"} className="min-h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-50">{busyId === "new-template" ? "Saving…" : "Save draft"}</button></div>
        </form></details>
        <div className="space-y-3">{templates?.items.map((template) => <article key={template.id} className="grid gap-4 rounded-2xl border border-border/70 p-4 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center">
          <Image src={template.previewImageUrl} alt="" width={176} height={132} sizes="88px" className="aspect-[4/3] w-full rounded-xl object-cover sm:w-[88px]" />
          <div className="min-w-0"><h2 className="truncate font-medium">{template.name}</h2><p className="text-sm text-muted-foreground">/{template.slug} · {template.category}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{template.status}</p></div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => beginTemplateEdit(template)} className="min-h-10 rounded-full border border-border px-4 text-xs font-medium hover:bg-secondary">{editingTemplateId === template.id ? "Editing" : "Edit"}</button><button type="button" disabled={busyId === template.id} onClick={() => void changeTemplateStatus(template)} className="min-h-10 rounded-full border border-border px-4 text-xs font-medium hover:bg-secondary disabled:opacity-50">{busyId === template.id ? "Saving…" : template.status === "published" ? "Unpublish" : "Publish"}</button></div>
          {editingTemplateId === template.id && <form onSubmit={(event) => void saveTemplateEdit(event, template)} className="grid gap-3 border-t border-border pt-4 sm:col-span-3 sm:grid-cols-2">
            <label className="text-xs font-medium">Template name<Input required maxLength={100} value={editingTemplateForm.name} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, name: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Slug<Input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={editingTemplateForm.slug} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, slug: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label>
            <label className="text-xs font-medium sm:col-span-2">Description<Input required maxLength={500} value={editingTemplateForm.description} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, description: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Category<select value={editingTemplateForm.category} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, category: event.currentTarget.value })} className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="ceremony">Ceremony</option><option value="reception">Reception</option><option value="save-the-date">Save the date</option><option value="wedding-weekend">Wedding weekend</option><option value="elopement">Elopement</option></select></label>
            <label className="text-xs font-medium">Styles<Input required value={editingTemplateForm.styles} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, styles: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Hex colors<Input required value={editingTemplateForm.colors} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, colors: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><label className="text-xs font-medium">Tags<Input value={editingTemplateForm.tags} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, tags: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label>
            <label className="text-xs font-medium sm:col-span-2">Cloudinary preview image URL<Input type="url" required value={editingTemplateForm.previewImageUrl} onChange={(event) => setEditingTemplateForm({ ...editingTemplateForm, previewImageUrl: event.currentTarget.value })} className="mt-1 h-10 rounded-xl" /></label><div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={busyId === template.id} className="min-h-10 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground disabled:opacity-50">{busyId === template.id ? "Saving…" : "Save changes"}</button><button type="button" onClick={() => setEditingTemplateId(null)} className="min-h-10 rounded-full border border-border px-4 text-xs">Cancel</button></div>
          </form>}
        </article>)}{templates?.items.length === 0 && <EmptyState label="No templates found." />}</div>
      </div>}
      {pagination && pagination.pages > 1 && <nav aria-label={`${section} pagination`} className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4"><p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.pages} · {formatCount(pagination.total)} total</p><div className="flex gap-2"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="min-h-10 rounded-full border border-border px-4 text-xs disabled:opacity-40">Previous</button><button type="button" disabled={page >= pagination.pages || loading} onClick={() => setPage((value) => value + 1)} className="min-h-10 rounded-full border border-border px-4 text-xs disabled:opacity-40">Next</button></div></nav>}
    </section>}
  </div>;
}

function LoadingState() { return <div role="status" className="rounded-2xl bg-secondary/60 px-5 py-8 text-center text-sm text-muted-foreground">Loading admin data…</div>; }
function EmptyState({ label }: { label: string }) { return <p className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">{label}</p>; }
