import { clientEnv } from "@/lib/env";

export type SupportCategory = "account" | "invitation" | "template" | "media" | "rsvp" | "other";
export type SupportStatus = "open" | "in-progress" | "resolved" | "closed";

export interface SupportTicket {
  id: string;
  name: string;
  email: string;
  subject: string;
  category: SupportCategory;
  message: string;
  status: SupportStatus;
  adminResponse: string | null;
  adminRespondedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Envelope<T> { success: boolean; message: string; data?: T }
export interface ContactInput { name: string; email: string; subject: string; category: SupportCategory; message: string; website: string }

async function supportRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(new URL(path, clientEnv.NEXT_PUBLIC_API_URL), {
    ...init,
    credentials: "include",
    headers: { ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  let body: Envelope<T>;
  try { body = await response.json() as Envelope<T>; }
  catch { throw new Error("The support service returned an unreadable response."); }
  if (!response.ok || !body.success || body.data === undefined) throw new Error(body.message || "Your support request could not be completed.");
  return body.data;
}

export function submitSupportContact(input: ContactInput) {
  return supportRequest<{ submitted: true; ticketId: string | null }>("/api/support/contact", { method: "POST", body: JSON.stringify(input) });
}

export function getMySupportTickets(signal?: AbortSignal) {
  return supportRequest<{ tickets: SupportTicket[]; pagination: { page: number; limit: number; total: number; pages: number } }>("/api/support/tickets?limit=20", { signal, cache: "no-store" });
}
