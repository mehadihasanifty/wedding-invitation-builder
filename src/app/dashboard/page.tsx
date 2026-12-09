import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Heart, UserRound } from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { InvitationsDashboard } from "@/components/dashboard/invitations-dashboard";
import { requireServerUser } from "@/lib/auth-server";

export const metadata: Metadata = { title: "Your invitations", robots: { index: false, follow: false } };

export default function DashboardPage() {
  return <Suspense fallback={<DashboardFallback />}><DashboardContent /></Suspense>;
}

async function DashboardContent() {
  const user = await requireServerUser();
  return <main className="min-h-screen bg-background">
    <header className="border-b border-border/70 bg-card/70"><div className="mx-auto flex max-w-7xl items-center justify-between px-page py-5"><Link href="/" className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"><Heart aria-hidden="true" className="size-4" /></span><span className="font-heading text-xl">Everafter</span></Link><div className="flex items-center gap-3"><Link href="/profile" className="rounded-full p-2 text-sm hover:bg-secondary" aria-label="Edit profile"><UserRound aria-hidden="true" className="size-5" /></Link><SignOutButton /></div></div></header>
    <section className="mx-auto max-w-7xl px-page py-10 sm:py-14"><p className="text-xs tracking-[0.2em] text-brand-botanical">YOUR WORKSPACE</p><h1 className="mt-3 font-heading text-4xl sm:text-5xl">Welcome, {user.name}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Keep every celebration organized, from the first draft to the final details.</p><div className="mt-9"><InvitationsDashboard /></div></section>
  </main>;
}

function DashboardFallback() {
  return <main className="min-h-screen animate-pulse bg-background px-page py-12"><div className="mx-auto max-w-7xl"><div className="h-4 w-36 rounded bg-secondary" /><div className="mt-5 h-12 max-w-lg rounded bg-secondary" /><div className="mt-4 h-5 max-w-xl rounded bg-secondary" /><div className="mt-10 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-28 rounded-3xl bg-secondary" />)}</div><div className="mt-10 h-96 rounded-3xl bg-secondary" /></div></main>;
}
