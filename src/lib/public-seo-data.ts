import { cache } from "react";
import { clientEnv } from "@/lib/env";
import type { PublicInvitation } from "@/lib/invitation-api";
import type { TemplateCardData } from "@/lib/templates-api";

interface ApiEnvelope<T> { success: boolean; data?: T }

export const getInvitationForMetadata = cache(async (slug: string): Promise<PublicInvitation | null> => {
  try {
    const response = await fetch(new URL(`/api/invitations/public/${encodeURIComponent(slug)}`, clientEnv.NEXT_PUBLIC_API_URL), { cache: "no-store" });
    const body = await response.json() as ApiEnvelope<PublicInvitation>;
    return response.ok && body.success && body.data ? body.data : null;
  } catch {
    return null;
  }
});

export const getTemplateForMetadata = cache(async (slug: string): Promise<TemplateCardData | null> => {
  try {
    const response = await fetch(new URL(`/api/templates/${encodeURIComponent(slug)}`, clientEnv.NEXT_PUBLIC_API_URL), { cache: "no-store" });
    const body = await response.json() as ApiEnvelope<TemplateCardData>;
    return response.ok && body.success && body.data ? body.data : null;
  } catch {
    return null;
  }
});
