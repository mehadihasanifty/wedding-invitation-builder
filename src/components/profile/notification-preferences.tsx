"use client";

import { useEffect, useState } from "react";
import { clientEnv } from "@/lib/env";

type Preferences = { invitationEmailsEnabled: boolean; rsvpEmailsEnabled: boolean; emailConfigured: boolean };

export function NotificationPreferences() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void fetch(new URL("/api/users/me/notifications", clientEnv.NEXT_PUBLIC_API_URL), { credentials: "include" })
      .then(async (response) => {
        const body = await response.json() as { success: boolean; message: string; data?: Preferences };
        if (!response.ok || !body.success || !body.data) throw new Error(body.message || "Notification settings could not be loaded.");
        if (active) setPreferences(body.data);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Notification settings could not be loaded."); });
    return () => { active = false; };
  }, []);

  async function save(field: "invitationEmailsEnabled" | "rsvpEmailsEnabled", enabled: boolean) {
    if (!preferences) return;
    const previous = preferences;
    setPreferences({ ...previous, [field]: enabled });
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(new URL("/api/users/me/notifications", clientEnv.NEXT_PUBLIC_API_URL), {
        method: "PATCH", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ [field]: enabled }),
      });
      const body = await response.json() as { success: boolean; message: string; data?: Preferences };
      if (!response.ok || !body.success || !body.data) throw new Error(body.message || "Notification settings could not be saved.");
      setPreferences(body.data); setMessage("Notification preferences saved.");
    } catch (cause) {
      setPreferences(previous); setError(cause instanceof Error ? cause.message : "Notification settings could not be saved.");
    } finally { setBusy(false); }
  }

  return <section className="border-t border-border pt-8" aria-labelledby="notification-title">
    <h2 id="notification-title" className="text-2xl">Email notifications</h2>
    <p className="mt-2 text-sm text-muted-foreground">Choose which wedding activity updates arrive by email.</p>
    {!preferences && !error && <p role="status" className="mt-4 text-sm text-muted-foreground">Loading notification preferences…</p>}
    {preferences && <div className="mt-5 space-y-4">
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 accent-primary" checked={preferences.invitationEmailsEnabled} disabled={busy} onChange={(event) => void save("invitationEmailsEnabled", event.currentTarget.checked)} /><span><span className="font-medium">Invitation updates</span><span className="mt-1 block text-muted-foreground">Publishing, unpublishing, and occasional updates to published invitations.</span></span></label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 accent-primary" checked={preferences.rsvpEmailsEnabled} disabled={busy} onChange={(event) => void save("rsvpEmailsEnabled", event.currentTarget.checked)} /><span><span className="font-medium">Guest RSVP alerts</span><span className="mt-1 block text-muted-foreground">A short notice when a guest responds, with a link to your private response list.</span></span></label>
      {!preferences.emailConfigured && <p className="text-sm text-muted-foreground">Email delivery is not configured yet. These preferences will apply when the email provider is enabled.</p>}
    </div>}
    {message && <p className="mt-4 text-sm text-brand-botanical" role="status">{message}</p>}
    {error && <p className="mt-4 text-sm text-destructive" role="alert">{error}</p>}
  </section>;
}
