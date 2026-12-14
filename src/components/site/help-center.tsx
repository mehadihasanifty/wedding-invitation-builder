"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const articles = [
  { section: "Getting started", title: "Start a wedding invitation", steps: ["Sign in or create an account.", "Open the template gallery and preview a published design.", "Choose Use this template to open the guided invitation editor.", "Complete the sections you need, then save a draft before publishing."] },
  { section: "Choosing a template", title: "Browse and preview templates", steps: ["Open Templates from the site navigation.", "Search by name or filter by category, style, or color.", "Open a template to see its preview, design information, and supported customizations.", "The builder uses the selected template’s stable ID; previewing a template does not create an invitation."] },
  { section: "Creating an invitation", title: "Add your wedding information", steps: ["The editor guides you through bride and groom details, family information, date and time, event schedule, venue, message, gallery, music, and additional details.", "Use the previous and next controls to move between sections; entered values stay in the draft.", "Follow the field messages to correct missing or invalid information."] },
  { section: "Customizing wedding details", title: "Personalize the invitation", steps: ["Available copy, color, type, photo, and section options depend on the chosen template.", "Use the editor preview to review your work on desktop, tablet, or mobile sizes.", "Keep names and celebration details accurate before publishing; only the invitation fields you choose to include appear publicly."] },
  { section: "Uploading photos", title: "Upload photos and audio", steps: ["Use the Photo and Media section in the editor to add portraits, a cover image, gallery images, or optional background audio.", "Images accept JPG, PNG, and WebP; portrait and gallery images are limited to 10 MB and cover images to 12 MB.", "Background audio accepts MP3, M4A, OGG, and WAV up to 20 MB.", "Uploads require Cloudinary to be configured. Uploaded assets use deliverable URLs, so only upload media you are comfortable showing to people with the invitation link."] },
  { section: "Saving and editing drafts", title: "Save and return to a draft", steps: ["Use Save Draft in the editor; changes are also saved through the editor’s autosave flow when an invitation exists.", "Open My Invitations from the dashboard to continue editing a saved draft.", "A draft remains private until you publish it. Duplicating an invitation creates a new draft."] },
  { section: "Publishing invitations", title: "Publish or take an invitation offline", steps: ["Save the latest changes, then complete the required names, date and time zone, event, and venue details.", "Choose Publish invitation to make the invitation available at its public URL.", "You may edit the public slug from the publishing panel. Unpublishing makes the public invitation unavailable while retaining it in your account."] },
  { section: "Sharing invitations and QR codes", title: "Share a public invitation", steps: ["After publishing, copy the public invitation URL or use the WhatsApp sharing control.", "The publishing panel displays a QR code that opens the public invitation.", "Only share a link after checking its content and media; anyone with the published URL can view the invitation."] },
  { section: "Managing RSVPs", title: "Enable and review guest replies", steps: ["Turn on RSVP in the invitation’s publishing panel. Guests can respond after the invitation is published.", "Open the invitation’s guest management area in your dashboard to review replies, filter the list, and export responses.", "Guest names and responses are private to the invitation owner and are not shown on the public invitation page."] },
  { section: "Account and security", title: "Sign-in and password recovery", steps: ["Use your account email and password to sign in. Profile settings include account details and password management.", "Use Forgot password from the sign-in screen if password recovery email is configured for this environment.", "If recovery is unavailable or you cannot access your account, contact support without sharing your password."] },
  { section: "Troubleshooting", title: "Resolve common issues", steps: ["If an upload fails, check its file type and size and try again. Uploads also require Cloudinary configuration.", "If publishing is blocked, review the required names, wedding date and time zone, at least one scheduled event, and venue address.", "If a saved invitation is missing, confirm you are signed into the account that owns it and check My Invitations.", "If a public link stops working, confirm the invitation is published and that its slug has not changed."] },
];

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return articles.filter((article) => {
      const content = `${article.section} ${article.title} ${article.steps.join(" ")}`.toLowerCase();
      return terms.every((term) => content.includes(term));
    });
  }, [query]);

  return <section aria-label="Help articles" className="mt-9">
    <label className="relative block max-w-xl"><span className="sr-only">Search help articles</span><Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Search topics, such as photos or publishing" className="h-12 rounded-full pl-11" /></label>
    <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">{filtered.length} {filtered.length === 1 ? "article" : "articles"} found</p>
    {filtered.length === 0 ? <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">No help articles match that search. Try another word or contact support.</p> : <div className="mt-5 divide-y divide-border border-y border-border">{filtered.map((article) => <details key={article.title} className="group py-5"><summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-medium marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"><span><span className="mb-1 block text-xs font-normal uppercase tracking-wide text-brand-botanical">{article.section}</span>{article.title}</span><span aria-hidden="true" className="text-lg text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span></summary><ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">{article.steps.map((step) => <li key={step}>{step}</li>)}</ol></details>)}</div>}
  </section>;
}
