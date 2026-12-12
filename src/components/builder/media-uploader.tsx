"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { LoaderCircle, Trash2, UploadCloud } from "lucide-react";
import { deleteMediaAsset, formatBytes, uploadMedia, validateMediaFile, type MediaPurpose, type MediaReference } from "@/lib/media-api";

const acceptedFiles: Record<MediaPurpose, string> = {
  "bride-photo": "image/jpeg,image/png,image/webp",
  "groom-photo": "image/jpeg,image/png,image/webp",
  "cover-image": "image/jpeg,image/png,image/webp",
  "gallery-image": "image/jpeg,image/png,image/webp",
  "background-audio": "audio/mpeg,audio/mp4,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav",
};

interface MediaUploaderProps {
  purpose: MediaPurpose;
  label: string;
  value: MediaReference | null;
  onChange: (value: MediaReference | null) => void;
  onBusyChange?: (busy: boolean) => void;
}

export function MediaUploader({ purpose, label, value, onChange, onBusyChange }: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "uploading" | "deleting" | "failed">("idle");
  const [error, setError] = useState("");
  const isAudio = purpose === "background-audio";
  const maxBytes = purpose === "cover-image" ? 12 * 1024 * 1024 : isAudio ? 20 * 1024 * 1024 : 10 * 1024 * 1024;

  async function startUpload(file: File) {
    setSelectedFile(file);
    setError("");
    const validationError = validateMediaFile(file, purpose);
    if (validationError) { setSelectedFile(null); setStatus("failed"); setError(validationError); return; }
    setProgress(0);
    setStatus("uploading");
    onBusyChange?.(true);
    try {
      const asset = await uploadMedia(file, purpose, setProgress);
      onChange({ mediaAssetId: asset.id, url: asset.secureUrl });
      setSelectedFile(null);
      setStatus("idle");
    } catch (uploadError) {
      setStatus("failed");
      setError(uploadError instanceof Error ? uploadError.message : "The upload failed. Please retry.");
    } finally {
      onBusyChange?.(false);
    }
  }

  async function removeAsset() {
    if (!value) return;
    setError("");
    if (!value.mediaAssetId) { onChange(null); return; }
    setStatus("deleting");
    onBusyChange?.(true);
    try {
      await deleteMediaAsset(value.mediaAssetId);
      onChange(null);
      setStatus("idle");
    } catch (deleteError) {
      setStatus("failed");
      setError(deleteError instanceof Error ? deleteError.message : "The file could not be deleted. Please retry.");
    } finally {
      onBusyChange?.(false);
    }
  }

  return <div className="space-y-3">
    {value && <div className="overflow-hidden rounded-2xl border border-border bg-secondary/40">
      {isAudio
        ? <div className="space-y-2 p-4"><p className="truncate text-sm font-medium">{value.url.split("/").pop()?.split(".").at(-1)?.toUpperCase() || "Wedding audio"}</p><audio controls preload="none" src={value.url} className="w-full" aria-label={label} /></div>
        : <Image src={value.url} alt={`${label} preview`} width={960} height={640} sizes="(max-width: 640px) 100vw, 520px" className="h-52 w-full object-cover" />}
    </div>}
    <div className="flex flex-wrap items-center gap-3">
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-secondary focus-within:ring-2 focus-within:ring-ring">
        {status === "uploading" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> : <UploadCloud aria-hidden="true" className="size-4" />}
        {value ? "Replace file" : `Choose ${isAudio ? "audio" : "image"}`}
        <input ref={inputRef} type="file" accept={acceptedFiles[purpose]} disabled={status === "uploading" || status === "deleting"} aria-label={label} className="sr-only" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void startUpload(file); }} />
      </label>
      {value && <button type="button" onClick={() => void removeAsset()} disabled={status === "uploading" || status === "deleting"} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-destructive transition hover:bg-destructive/5 disabled:opacity-50"><Trash2 aria-hidden="true" className="size-4" />{status === "deleting" ? "Deleting…" : "Delete file"}</button>}
      {!value && <span className="text-xs text-muted-foreground">Maximum {formatBytes(maxBytes)} · {acceptedFiles[purpose].split(",").filter((item) => item.startsWith(".") || item.includes("/")).map((item) => item.replace("image/", "").replace("audio/", "").replace(".", "").toUpperCase()).filter((item, index, list) => list.indexOf(item) === index).join(", ")}</span>}
    </div>
    {status === "uploading" && <div className="space-y-1.5"><div role="progressbar" aria-label={`Uploading ${label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none" style={{ width: `${progress}%` }} /></div><p role="status" className="text-xs text-muted-foreground">Uploading {progress}%</p></div>}
    {status === "failed" && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{error}</p>{selectedFile && <button type="button" onClick={() => void startUpload(selectedFile)} className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-medium hover:bg-destructive/5">Retry upload</button>}</div>}
    {value && <p className="text-xs text-muted-foreground">Image previews are responsively optimized by Next.js and Cloudinary delivery.</p>}
    <p className="text-xs leading-5 text-muted-foreground">Uploads are stored with Cloudinary and use directly deliverable media URLs. Only upload files you are comfortable making available to people who can access the link; published invitations display their selected media publicly.</p>
  </div>;
}
