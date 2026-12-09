import { clientEnv } from "@/lib/env";
import { z } from "zod";

export const MEDIA_PURPOSES = ["bride-photo", "groom-photo", "cover-image", "gallery-image", "background-audio"] as const;
export type MediaPurpose = typeof MEDIA_PURPOSES[number];
export const mediaAssetIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

export interface MediaAsset {
  id: string;
  purpose: MediaPurpose;
  assetId: string;
  publicId: string;
  resourceType: "image" | "video";
  secureUrl: string;
  format: string;
  bytes: number;
  width?: number;
  height?: number;
}

export interface MediaReference { mediaAssetId: string; url: string }
interface ApiEnvelope<T> { success: boolean; message: string; data?: T }
const policies: Record<MediaPurpose, { formats: string[]; mimeTypes: string[]; maxBytes: number }> = {
  "bride-photo": { formats: ["jpg", "jpeg", "png", "webp"], mimeTypes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 10 * 1024 * 1024 },
  "groom-photo": { formats: ["jpg", "jpeg", "png", "webp"], mimeTypes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 10 * 1024 * 1024 },
  "cover-image": { formats: ["jpg", "jpeg", "png", "webp"], mimeTypes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 12 * 1024 * 1024 },
  "gallery-image": { formats: ["jpg", "jpeg", "png", "webp"], mimeTypes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 10 * 1024 * 1024 },
  "background-audio": { formats: ["mp3", "m4a", "ogg", "wav"], mimeTypes: ["audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/x-wav"], maxBytes: 20 * 1024 * 1024 },
};

export function validateMediaFile(file: Pick<File, "name" | "type" | "size">, purpose: MediaPurpose) {
  const policy = policies[purpose];
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!policy.formats.includes(extension) || (file.type && !policy.mimeTypes.includes(file.type))) {
    return `Choose a ${policy.formats.join(", ")} file.`;
  }
  if (file.size <= 0 || file.size > policy.maxBytes) return `This file must be smaller than ${formatBytes(policy.maxBytes)}.`;
  return null;
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(0)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(new URL(path, clientEnv.NEXT_PUBLIC_API_URL), {
    ...init,
    credentials: "include",
    headers: { ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  let body: ApiEnvelope<T>;
  try { body = await response.json() as ApiEnvelope<T>; }
  catch { throw new Error("The media service returned an unreadable response."); }
  if (!response.ok || !body.success) throw new Error(body.message || "The media request failed.");
  if (body.data === undefined) throw new Error("The media service returned no data.");
  return body.data;
}

function uploadThroughServer(file: File, purpose: MediaPurpose, onProgress: (percent: number) => void) {
  return new Promise<MediaAsset>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", new URL(`/api/media/upload?purpose=${encodeURIComponent(purpose)}`, clientEnv.NEXT_PUBLIC_API_URL).toString());
    request.withCredentials = true;
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener("error", () => reject(new Error("Upload interrupted. Check your connection and retry.")));
    request.addEventListener("abort", () => reject(new Error("Upload was cancelled.")));
    request.addEventListener("load", () => {
      let response: ApiEnvelope<MediaAsset>;
      try { response = JSON.parse(request.responseText) as typeof response; }
      catch { reject(new Error("The media service returned an unreadable upload response.")); return; }
      if (request.status < 200 || request.status >= 300 || !response.success || !response.data) {
        reject(new Error(response.message || "The media service rejected this upload."));
        return;
      }
      resolve(response.data);
    });

    const body = new FormData();
    body.append("file", file);
    request.send(body);
  });
}

export async function uploadMedia(file: File, purpose: MediaPurpose, onProgress: (percent: number) => void) {
  const validationError = validateMediaFile(file, purpose);
  if (validationError) throw new Error(validationError);
  return uploadThroughServer(file, purpose, onProgress);
}

export function deleteMediaAsset(mediaAssetId: string) {
  return apiRequest<{ id: string }>(`/api/media/${encodeURIComponent(mediaAssetId)}`, { method: "DELETE" });
}
