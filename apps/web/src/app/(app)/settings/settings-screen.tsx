"use client";

import { useQuery } from "@tanstack/react-query";
import { DangerSection } from "@/components/settings/danger-section";
import { DataSection, LearningSection, NotificationsSection, type LearningPrefs } from "@/components/settings/preferences-sections";
import { ProfileSection } from "@/components/settings/profile-section";
import { SecuritySection } from "@/components/settings/security-section";
import { Alert } from "@/components/ui/field";
import { endpoints, queryKeys } from "@/lib/api";
import type { AccountOverview } from "@/lib/api/contracts";

const SECTIONS = [
  ["profile", "Profile"],
  ["security", "Security"],
  ["learning", "Learning"],
  ["notifications", "Notifications"],
  ["data", "Your data"],
  ["danger", "Delete account"],
] as const;

export function SettingsScreen({ account: initial, learning, emailChanged }: { account: AccountOverview; learning: LearningPrefs; emailChanged: boolean }) {
  const { data: account = initial } = useQuery({
    queryKey: queryKeys.account,
    queryFn: endpoints.account.get,
    initialData: initial,
  });

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <span className="eyebrow text-primary-ink">Settings</span>
        <h1 className="m-0 text-[30px] font-bold tracking-[-0.02em]">Your account</h1>
        <nav aria-label="Settings sections" className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="font-medium text-ink-2 hover:text-primary-ink">
              {label}
            </a>
          ))}
        </nav>
      </header>
      {emailChanged && <Alert tone="info">Your email address was updated to {account.email}.</Alert>}
      <div className="flex max-w-[720px] flex-col gap-6">
        <ProfileSection account={account} />
        <SecuritySection account={account} />
        <LearningSection initial={learning} />
        <NotificationsSection account={account} />
        <DataSection />
        <DangerSection account={account} />
      </div>
    </>
  );
}
