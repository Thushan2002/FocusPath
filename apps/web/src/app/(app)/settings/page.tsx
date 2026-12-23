import type { Metadata } from "next";
import { DEFAULTS } from "@focuspath/shared";
import { requireUser } from "@/server/auth/session";
import { getAccountOverview } from "@/server/dal/account";
import { getProfile } from "@/server/dal/profile";
import { SettingsScreen } from "./settings-screen";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const user = await requireUser();
  const [account, profile, sp] = await Promise.all([getAccountOverview(user.id), getProfile(user.id), searchParams]);
  return (
    <SettingsScreen
      account={account}
      learning={{
        dailyMinutes: profile?.dailyMinutes ?? 60,
        targetMonths: profile?.targetMonths ?? 6,
        timezone: profile?.timezone ?? DEFAULTS.timezone,
      }}
      emailChanged={sp.email === "changed"}
    />
  );
}
