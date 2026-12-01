import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { getAuctionSummary, getSettings } from "@/lib/data";
import { isDemoMode } from "@/lib/db";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const user=await requireUser();
  const [settings,auctionSummary,jar]=await Promise.all([getSettings(),getAuctionSummary(user),cookies()]);
  const reminderKey=`${auctionSummary.day}:${user.id}`,reminderCookie=jar.get("auction_reminder_seen")?.value;
  const seen=reminderCookie===reminderKey||reminderCookie===encodeURIComponent(reminderKey);
  const showReminder=["AE","LEAD_AE"].includes(user.role)&&auctionSummary.available>0&&auctionSummary.claimedToday===0&&!seen;
  return <AppShell user={user} settings={settings} demo={isDemoMode()} auction={{available:auctionSummary.available,claimedToday:auctionSummary.claimedToday,showReminder,reminderKey}}>{children}</AppShell>;
}
