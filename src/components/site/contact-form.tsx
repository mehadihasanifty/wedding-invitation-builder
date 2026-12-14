"use client";

import { useState } from "react";
import { z } from "zod";
import { submitSupportContact } from "@/lib/support-api";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  subject: z.string().trim().min(4, "Add a short subject.").max(160),
  category: z.enum(["account", "invitation", "template", "media", "rsvp", "other"]),
  message: z.string().trim().min(15, "Add a little more detail (at least 15 characters).").max(5000),
  website: z.string().max(200),
}).strict();

const fields: { name: keyof z.infer<typeof contactSchema>; label: string }[] = [
  { name: "name", label: "Name" }, { name: "email", label: "Email" },
  { name: "subject", label: "Subject" }, { name: "message", label: "Message" },
];

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; message: string; ticketId?: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]); setNotice(null);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((issue) => `${fields.find((field) => field.name === issue.path[0])?.label ?? "Request"}: ${issue.message}`));
      return;
    }
    setBusy(true);
    try {
      const result = await submitSupportContact(parsed.data);
      setNotice({ kind: "success", message: "Your support request was received. Keep the reference below. If support email is configured, replies may also be sent to your email address.", ...(result.ticketId ? { ticketId: result.ticketId } : {}) });
      form.reset();
    } catch (cause) {
      setNotice({ kind: "error", message: cause instanceof Error ? cause.message : "Your request could not be submitted. Please try again later." });
    } finally { setBusy(false); }
  }

  return <form onSubmit={(event) => void submit(event)} noValidate className="mt-8 space-y-5" aria-describedby="contact-privacy-note">
    {errors.length > 0 && <div role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive"><p className="font-medium">Check these fields:</p><ul className="mt-2 list-disc space-y-1 pl-5">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
    {notice && <div role={notice.kind === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm leading-6 ${notice.kind === "error" ? "border-destructive/25 bg-destructive/5 text-destructive" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}><p>{notice.message}</p>{notice.ticketId && <p className="mt-1 break-all text-xs">Reference: {notice.ticketId}</p>}</div>}
    <label className="block text-sm font-medium">Name<Input name="name" autoComplete="name" required minLength={2} maxLength={100} className="mt-2 h-11 rounded-xl" /></label>
    <label className="block text-sm font-medium">Email<Input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-2 h-11 rounded-xl" /></label>
    <label className="block text-sm font-medium">Issue category<select name="category" defaultValue="other" className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="account">Account and sign-in</option><option value="invitation">Invitation editing or publishing</option><option value="template">Templates</option><option value="media">Photo and media uploads</option><option value="rsvp">Guest replies and RSVP</option><option value="other">Other</option></select></label>
    <label className="block text-sm font-medium">Subject<Input name="subject" required minLength={4} maxLength={160} className="mt-2 h-11 rounded-xl" /></label>
    <label className="block text-sm font-medium">Message<Textarea name="message" required minLength={15} maxLength={5000} rows={6} className="mt-2 rounded-xl" aria-describedby="contact-privacy-note" /></label>
    <label aria-hidden="true" className="absolute -left-[10000px] top-auto size-px overflow-hidden"><span>Website</span><input name="website" tabIndex={-1} autoComplete="off" /></label>
    <p id="contact-privacy-note" className="text-xs leading-5 text-muted-foreground">Please don’t include passwords, payment details, or private guest information. We use your details to respond to this request.</p>
    <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Sending…" : "Send support request"}</button>
  </form>;
}
