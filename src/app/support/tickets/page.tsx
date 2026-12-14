import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ContentPage } from "@/components/site/content-page";
import { SupportTicketHistory } from "@/components/site/support-ticket-history";
import { getServerUser } from "@/lib/auth-server";

export const metadata: Metadata = { title: "Your support requests", robots: { index: false, follow: false } };

export default async function SupportTicketsPage() {
  const user = await getServerUser();
  if (!user) redirect("/login?callbackURL=%2Fsupport%2Ftickets");
  return <ContentPage title="Your support requests" description="Private request history for your account."><SupportTicketHistory /></ContentPage>;
}
