import { clientEnv } from "@/lib/env";

export interface AdminOverview {
  users: number;
  templates: { total: number; published: number };
  invitations: { total: number; published: number };
  guestResponses: number;
  invitationViews: number;
  mediaAssets: number;
}
export interface AdminUser { id: string; name: string; email: string; emailVerified: boolean; createdAt: string; role: string; banned: boolean; banReason: string | null; banExpires: string | null }
export interface AdminTemplate { id: string; name: string; slug: string; description: string; category: string; styles: string[]; colors: string[]; tags: string[]; previewImageUrl: string; status: "draft" | "published" | "archived"; updatedAt: string }
export interface AdminInvitation { id: string; ownerId: string; names: string; templateName: string; status: "draft" | "published"; publicSlug?: string; moderationStatus: "active" | "restricted"; moderationReason: string | null; updatedAt: string }
export interface AdminDeletionRequest { userId: string; name: string; email: string | null; status: "pending" | "processing"; requestedAt: string }
export interface AdminSupportTicket { id: string; name: string; email: string; subject: string; category: string; message: string; status: "open" | "in-progress" | "resolved" | "closed"; adminResponse: string | null; adminRespondedAt: string | null; createdAt: string; updatedAt: string }
export interface AdminTemplateCreateInput { name: string; slug: string; description: string; category: string; styles: string[]; colors: string[]; tags: string[]; previewImageUrl: string; previewSections: { key: string; title: string; description: string }[]; designInfo: { layout: string; headingFont: string; bodyFont: string; motif: string }; supportedCustomization: string[]; renderDefinition: unknown }
export interface AdminPage<T> { items: T[]; pagination: { page: number; limit: number; total: number; pages: number } }
interface Envelope<T> { success: boolean; message: string; data?: T }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(new URL(path, clientEnv.NEXT_PUBLIC_API_URL), {
    ...init,
    credentials: "include",
    headers: { ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  let body: Envelope<T>;
  try { body = await response.json() as Envelope<T>; }
  catch { throw new Error("The admin service returned an unreadable response."); }
  if (!response.ok || !body.success || body.data === undefined) throw new Error(body.message || "The admin request could not be completed.");
  return body.data;
}

export function getAdminOverview(signal?: AbortSignal) { return request<AdminOverview>("/api/admin/overview", { signal, cache: "no-store" }); }
export async function getAdminUsers(query: { q: string; page: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(query.page), limit: "12" });
  if (query.q) params.set("q", query.q);
  const result = await request<{ users: AdminUser[]; pagination: AdminPage<AdminUser>["pagination"] }>(`/api/admin/users?${params}`, { signal, cache: "no-store" });
  return { items: result.users, pagination: result.pagination };
}
export async function getAdminTemplates(query: { q: string; page: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(query.page), limit: "12" });
  if (query.q) params.set("q", query.q);
  const result = await request<{ templates: AdminTemplate[]; pagination: AdminPage<AdminTemplate>["pagination"] }>(`/api/admin/templates?${params}`, { signal, cache: "no-store" });
  return { items: result.templates, pagination: result.pagination };
}
export async function getAdminInvitations(query: { q: string; page: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(query.page), limit: "12" });
  if (query.q) params.set("q", query.q);
  const result = await request<{ invitations: AdminInvitation[]; pagination: AdminPage<AdminInvitation>["pagination"] }>(`/api/admin/invitations?${params}`, { signal, cache: "no-store" });
  return { items: result.invitations, pagination: result.pagination };
}
export function getAdminDeletionRequests(signal?: AbortSignal) { return request<AdminDeletionRequest[]>("/api/admin/deletion-requests", { signal, cache: "no-store" }); }
export function processAdminDeletionRequest(userId: string) { return request<{ deleted: true }>(`/api/admin/deletion-requests/${encodeURIComponent(userId)}/process`, { method: "POST" }); }
export function suspendAdminUser(id: string, reason: string) { return request<{ id: string; banned: boolean }>(`/api/admin/users/${encodeURIComponent(id)}/ban`, { method: "POST", body: JSON.stringify({ reason }) }); }
export function restoreAdminUser(id: string) { return request<{ id: string; banned: boolean }>(`/api/admin/users/${encodeURIComponent(id)}/unban`, { method: "POST" }); }
export function setAdminTemplateStatus(id: string, status: AdminTemplate["status"]) { return request<{ id: string; status: AdminTemplate["status"] }>(`/api/admin/templates/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); }
export function setAdminInvitationModeration(id: string, status: AdminInvitation["moderationStatus"], reason?: string) { return request<{ id: string; status: AdminInvitation["moderationStatus"]; reason: string | null }>(`/api/admin/invitations/${encodeURIComponent(id)}/moderation`, { method: "PATCH", body: JSON.stringify({ status, ...(reason ? { reason } : {}) }) }); }
export function createAdminTemplate(input: AdminTemplateCreateInput) { return request<{ id: string; slug: string; status: AdminTemplate["status"] }>("/api/admin/templates", { method: "POST", body: JSON.stringify(input) }); }
export function updateAdminTemplate(id: string, input: Pick<AdminTemplateCreateInput, "name" | "slug" | "description" | "category" | "styles" | "colors" | "tags" | "previewImageUrl">) { return request<{ id: string; slug: string; status: AdminTemplate["status"] }>(`/api/admin/templates/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) }); }
export async function getAdminSupportTickets(query: { q: string; status: AdminSupportTicket["status"] | "all"; page: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(query.page), limit: "12", status: query.status });
  if (query.q) params.set("q", query.q);
  const result = await request<{ tickets: AdminSupportTicket[]; pagination: AdminPage<AdminSupportTicket>["pagination"] }>(`/api/admin/support/tickets?${params}`, { signal, cache: "no-store" });
  return { items: result.tickets, pagination: result.pagination };
}
export function updateAdminSupportTicket(id: string, input: { status: AdminSupportTicket["status"]; response?: string }) { return request<AdminSupportTicket>(`/api/admin/support/tickets/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) }); }

