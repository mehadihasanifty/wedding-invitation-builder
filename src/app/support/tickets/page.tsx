import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ContentPage } from "@/components/site/content-page";
import { SupportTicketHistory } from "@/components/site/support-ticket-history";
import { getServerUser } from "@/lib/auth-server";

export const metadata: Metadata = { title: "Your support requests", robots: { index: false, follow: false } };

export default function SupportTicketsPage() {
  return <Suspense fallback={<p role="status" className="p-8 text-sm text-muted-foreground">Loading support requests…</p>}><SupportTicketsContent /></Suspense>;
}

async function SupportTicketsContent() {
  const user = await getServerUser();
  if (!user) redirect("/login?callbackURL=%2Fsupport%2Ftickets");
  return <ContentPage title="Your support requests" description="Private request history for your account."><SupportTicketHistory /></ContentPage>;
}
