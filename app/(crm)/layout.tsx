import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { isDemoMode } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([requireUser(), getSettings()]);
  return <AppShell user={user} settings={settings} demo={isDemoMode()}>{children}</AppShell>;
}
