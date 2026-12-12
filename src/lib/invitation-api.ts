import { clientEnv } from "@/lib/env";
import type { InvitationDraftData, InvitationRenderData } from "@/components/builder/invitation-schema";
import type { TemplateRenderDefinition } from "@/lib/templates-api";

export interface InvitationDraft {
  id: string;
  templateId: string;
  data: InvitationDraftData;
  templateSnapshot?: { snapshotVersion: 1; templateName: string; renderDefinition: TemplateRenderDefinition };
  currentStep: number;
  status: "draft" | "published";
  rsvpEnabled: boolean;
  moderationStatus: "active" | "restricted";
  moderationReason?: string | null;
  publicSlug?: string;
  publishedAt?: string | null;
  updatedAt: string;
}

export type PublicInvitation = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  artworkUrl: string | null;
  rsvpEnabled: boolean;
  templateSnapshot: NonNullable<InvitationDraft["templateSnapshot"]>;
  data: InvitationRenderData;
};

export type GuestResponse = { id: string; guestName: string; response: "attending" | "declined"; attendeeCount: number; message: string; createdAt: string };
export type GuestResponseList = {
  responses: GuestResponse[];
  pagination: InvitationListResult["pagination"];
  summary: { attending: number; declined: number; totalResponses: number; totalAttendees: number };
};
export type InvitationAnalytics = {
  views: number;
  uniqueVisits: number;
  rsvp: { totalResponses: number; attending: number; declined: number; attendees: number };
  activity: { date: string; views: number; uniqueVisits: number; responses: number; attendees: number }[];
  uniqueVisitsNote: string;
};

export interface InvitationListItem {
  id: string;
  templateId: string;
  templateName: string;
  templateSlug: string | null;
  previewImageUrl: string | null;
  coupleNames: string;
  status: "draft" | "published";
  moderationStatus: "active" | "restricted";
  moderationReason: string | null;
  currentStep: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvitationListResult {
  invitations: InvitationListItem[];
  pagination: { page: number; limit: number; total: number; pages: number; hasNextPage: boolean; hasPreviousPage: boolean };
  summary: { total: number; drafts: number; published: number };
}

interface ApiEnvelope<T> { success: boolean; message: string; data?: T; errors?: unknown }

function readableApiError(body: ApiEnvelope<unknown>, fallback: string) {
  if (Array.isArray(body.errors)) {
    const messages = body.errors.flatMap((item) => typeof item === "object" && item !== null && "message" in item && typeof item.message === "string" ? [item.message] : []);
    if (messages.length) return `${body.message} ${messages.join(" ")}`;
  }
  return body.message || fallback;
}

async function invitationRequest<T>(path: string, init?: RequestInit) {
  const response = await fetch(new URL(path, clientEnv.NEXT_PUBLIC_API_URL), {
    ...init,
    credentials: "include",
    headers: { ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  let body: ApiEnvelope<T>;
  try { body = await response.json() as ApiEnvelope<T>; }
  catch { throw new Error("The invitation service returned an unreadable response."); }
  if (!response.ok || !body.success) throw new Error(readableApiError(body, "The invitation request could not be completed."));
  if (!body.data) throw new Error("The invitation service returned no draft data.");
  return body.data;
}

export function getInvitationDraft(id: string, signal?: AbortSignal) {
  return invitationRequest<InvitationDraft>(`/api/invitations/drafts/${encodeURIComponent(id)}`, { signal, cache: "no-store" }).then((draft) => ({
    ...draft,
    data: {
      ...draft.data,
      bride: { ...draft.data.bride, photo: draft.data.bride.photo ?? null },
      groom: { ...draft.data.groom, photo: draft.data.groom.photo ?? null },
      gallery: { ...draft.data.gallery, coverImage: draft.data.gallery.coverImage ?? null, photos: draft.data.gallery.photos.map((photo) => ({ ...photo })) },
      music: { ...draft.data.music, mediaAssetId: draft.data.music.mediaAssetId ?? null },
    },
  }));
}

export function createInvitationDraft(input: { templateId: string; data: InvitationDraftData; currentStep: number }) {
  return invitationRequest<InvitationDraft>("/api/invitations/drafts", { method: "POST", body: JSON.stringify(input) });
}

export function updateInvitationDraft(id: string, input: { data: InvitationDraftData; currentStep: number }) {
  return invitationRequest<InvitationDraft>(`/api/invitations/drafts/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(input) });
}

export function getInvitationDrafts(filters: { q?: string; status?: "all" | "draft" | "published"; sort?: "recent" | "oldest" | "names"; page?: number; limit?: number }, signal?: AbortSignal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== "") query.set(key, String(value));
  return invitationRequest<InvitationListResult>(`/api/invitations/drafts${query.size ? `?${query}` : ""}`, { signal, cache: "no-store" });
}

export function duplicateInvitationDraft(id: string) {
  return invitationRequest<InvitationDraft>(`/api/invitations/drafts/${encodeURIComponent(id)}/duplicate`, { method: "POST" });
}

export function deleteInvitationDraft(id: string) {
  return invitationRequest<{ id: string }>(`/api/invitations/drafts/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function publishInvitation(id: string, input: { slug?: string } = {}) {
  return invitationRequest<InvitationDraft>(`/api/invitations/drafts/${encodeURIComponent(id)}/publish`, { method: "POST", body: JSON.stringify(input) });
}

export function unpublishInvitation(id: string) {
  return invitationRequest<InvitationDraft>(`/api/invitations/drafts/${encodeURIComponent(id)}/unpublish`, { method: "POST", body: JSON.stringify({}) });
}

export function updateInvitationSlug(id: string, slug: string) {
  return invitationRequest<InvitationDraft>(`/api/invitations/drafts/${encodeURIComponent(id)}/slug`, { method: "PATCH", body: JSON.stringify({ slug }) });
}

export function updateRsvpSettings(id: string, enabled: boolean) {
  return invitationRequest<{ invitationId: string; enabled: boolean }>(`/api/invitations/drafts/${encodeURIComponent(id)}/rsvp`, { method: "PUT", body: JSON.stringify({ enabled }) });
}

export function getGuestResponses(id: string, filters: { q?: string; status?: "all" | "attending" | "declined"; page?: number; limit?: number }, signal?: AbortSignal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== "") query.set(key, String(value));
  return invitationRequest<GuestResponseList>(`/api/invitations/drafts/${encodeURIComponent(id)}/guests${query.size ? `?${query}` : ""}`, { signal, cache: "no-store" });
}

export function getInvitationAnalytics(id: string, signal?: AbortSignal) {
  return invitationRequest<InvitationAnalytics>(`/api/invitations/drafts/${encodeURIComponent(id)}/analytics`, { signal, cache: "no-store" });
}

export async function exportGuestResponses(id: string) {
  const response = await fetch(new URL(`/api/invitations/drafts/${encodeURIComponent(id)}/guests/export`, clientEnv.NEXT_PUBLIC_API_URL), { credentials: "include", cache: "no-store" });
  if (!response.ok) {
    let body: ApiEnvelope<unknown>;
    try { body = await response.json() as ApiEnvelope<unknown>; }
    catch { throw new Error("The guest list could not be exported."); }
    throw new Error(readableApiError(body, "The guest list could not be exported."));
  }
  return response.blob();
}

export async function submitPublicRsvp(slug: string, input: { guestName: string; response: "attending" | "declined"; attendeeCount: number; message: string }) {
  const response = await fetch(new URL(`/api/invitations/public/${encodeURIComponent(slug)}/rsvp`, clientEnv.NEXT_PUBLIC_API_URL), {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input), cache: "no-store",
  });
  let body: ApiEnvelope<{ submitted: true }>;
  try { body = await response.json() as ApiEnvelope<{ submitted: true }>; }
  catch { throw new Error("Your RSVP could not be submitted. Please try again."); }
  if (!response.ok || !body.success) throw new Error(readableApiError(body, "Your RSVP could not be submitted."));
  return body.data;
}

export async function recordInvitationView(slug: string, visitorId: string) {
  await fetch(new URL(`/api/invitations/public/${encodeURIComponent(slug)}/views`, clientEnv.NEXT_PUBLIC_API_URL), {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ visitorId }), keepalive: true, cache: "no-store",
  });
}

export async function getPublicInvitation(slug: string, signal?: AbortSignal): Promise<PublicInvitation> {
  const response = await fetch(new URL(`/api/invitations/public/${encodeURIComponent(slug)}`, clientEnv.NEXT_PUBLIC_API_URL), { signal, cache: "no-store" });
  let body: ApiEnvelope<PublicInvitation>;
  try { body = await response.json() as ApiEnvelope<PublicInvitation>; }
  catch { throw new Error("This invitation could not be loaded."); }
  if (!response.ok || !body.success || !body.data) throw new Error(readableApiError(body, "This invitation could not be found."));
  return body.data;
}
