import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireServerUser } from "@/lib/auth-server";
import { clientEnv } from "@/lib/env";
import type { AdminOverview } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Platform administration", robots: { index: false, follow: false } };
const overviewSchema = z.object({ data: z.object({ users: z.number(), templates: z.object({ total: z.number(), published: z.number() }), invitations: z.object({ total: z.number(), published: z.number() }), guestResponses: z.number(), invitationViews: z.number(), mediaAssets: z.number() }) });

export default function AdminPage() {
  return <Suspense fallback={<AdminFallback />}><AdminContent /></Suspense>;
}

async function AdminContent() {
  const user = await requireServerUser();
  const cookie = (await headers()).get("cookie");
  let initialOverview: AdminOverview | null = null;
  let overviewResponse: Response | null = null;
  try {
    overviewResponse = await fetch(new URL("/api/admin/overview", clientEnv.NEXT_PUBLIC_API_URL), { headers: cookie ? { cookie } : {}, cache: "no-store", signal: AbortSignal.timeout(5000) });
  } catch { overviewResponse = null; }
  if (overviewResponse?.status === 403) redirect("/dashboard");
  if (overviewResponse?.status === 401) redirect("/login?callbackURL=%2Fadmin");
  if (overviewResponse?.ok) {
    try { initialOverview = overviewSchema.parse(await overviewResponse.json()).data; }
    catch { initialOverview = null; }
  }
  return <main className="min-h-screen bg-background"><header className="border-b border-border/70 bg-card/70"><div className="mx-auto flex max-w-7xl items-center justify-between px-page py-5"><div><p className="text-xs uppercase tracking-[0.18em] text-brand-botanical">Everafter</p><p className="font-heading text-2xl">Platform administration</p></div><div className="flex items-center gap-3"><span className="hidden text-sm text-muted-foreground sm:block">{user.email}</span><SignOutButton /></div></div></header><section className="mx-auto max-w-7xl px-page py-9 sm:py-12"><p className="text-xs tracking-[0.18em] text-brand-botanical">RESTRICTED WORKSPACE</p><h1 className="mt-2 font-heading text-4xl sm:text-5xl">Admin dashboard</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Review platform activity, moderate templates, and manage account access.</p><div className="mt-8"><AdminDashboard initialOverview={initialOverview} /></div></section></main>;
}

function AdminFallback() { return <main className="min-h-screen bg-background px-page py-12"><div role="status" className="mx-auto max-w-7xl animate-pulse"><div className="h-4 w-36 rounded bg-secondary" /><div className="mt-5 h-12 max-w-lg rounded bg-secondary" /><div className="mt-10 h-[30rem] rounded-3xl bg-secondary" /></div></main>; }
