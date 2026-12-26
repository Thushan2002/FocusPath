"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, useSyncExternalStore } from "react";
import { DAILY_MINUTES_OPTIONS, TARGET_MONTHS_OPTIONS } from "@focuspath/shared";
import { Button } from "@/components/ui/button";
import { Alert, Label } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { endpoints, queryKeys } from "@/lib/api";
import type { AccountOverview } from "@/lib/api/contracts";
import { getErrorMessage, isApiError } from "@/lib/errors";
import { cn } from "@/lib/utils/cn";
import { SavedNote, SettingsSection } from "./settings-section";

const chip = (on: boolean) =>
  cn(
    "h-11 rounded-full border-[1.5px] px-4 text-sm font-medium",
    on ? "border-primary bg-primary text-white" : "border-field bg-surface text-ink hover:bg-bg",
  );

// Browser-only values: read after hydration (the server snapshot is "none") so the server's
// timezone and Intl data can never cause a hydration mismatch.
const noSubscribe = () => () => {};
let allZones: string[] | undefined;
const clientZones = () =>
  (allZones ??= typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []);
const noZones: string[] = [];
const clientTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export interface LearningPrefs {
  dailyMinutes: number;
  targetMonths: number;
  timezone: string;
}

export function LearningSection({ initial }: { initial: LearningPrefs }) {
  const qc = useQueryClient();
  const [saved, setSaved] = useState<LearningPrefs>(initial);
  const [prefs, setPrefs] = useState<LearningPrefs>(initial);
  const [done, setDone] = useState(false);
  const dirty = prefs.dailyMinutes !== saved.dailyMinutes || prefs.targetMonths !== saved.targetMonths || prefs.timezone !== saved.timezone;
  const browserTz = useSyncExternalStore(noSubscribe, clientTz, () => null);
  const all = useSyncExternalStore(noSubscribe, clientZones, () => noZones);
  const zones = useMemo(() => [...new Set(["UTC", initial.timezone, ...all])].sort(), [initial.timezone, all]);

  const save = useMutation({
    mutationFn: () => endpoints.profile.update(prefs),
    onSuccess: () => {
      setSaved(prefs);
      setDone(true);
      // Daily minutes and timezone shape today's plan and streak days.
      void qc.invalidateQueries({ queryKey: queryKeys.today });
      void qc.invalidateQueries({ queryKey: queryKeys.roadmap });
    },
  });

  const set = (patch: Partial<LearningPrefs>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    setDone(false);
  };

  return (
    <SettingsSection id="learning" title="Learning preferences" description="Used to size your daily plan and count streak days.">
      <div className="flex flex-col gap-2">
        <span id="minutes-label" className="text-sm font-semibold">
          Daily study time
        </span>
        <div role="group" aria-labelledby="minutes-label" className="flex flex-wrap gap-2">
          {DAILY_MINUTES_OPTIONS.map((o) => (
            <button key={o.value} type="button" aria-pressed={prefs.dailyMinutes === o.value} className={chip(prefs.dailyMinutes === o.value)} onClick={() => set({ dailyMinutes: o.value })}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span id="months-label" className="text-sm font-semibold">
          Target timeline
        </span>
        <div role="group" aria-labelledby="months-label" className="flex flex-wrap gap-2">
          {TARGET_MONTHS_OPTIONS.map((m) => (
            <button key={m} type="button" aria-pressed={prefs.targetMonths === m} className={chip(prefs.targetMonths === m)} onClick={() => set({ targetMonths: m })}>
              {m} months
            </button>
          ))}
        </div>
        <span className="text-[13px] text-muted">Changing this doesn&apos;t rebuild your roadmap. Use &ldquo;Edit plan&rdquo; on the roadmap for that.</span>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="timezone">Timezone</Label>
        <div className="flex flex-wrap items-center gap-2">
          <select id="timezone" value={prefs.timezone} onChange={(e) => set({ timezone: e.target.value })} className="h-12 max-w-full rounded-lg border-[1.5px] border-field bg-surface px-3 text-[15px] text-ink">
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          {browserTz && browserTz !== prefs.timezone && zones.includes(browserTz) && (
            <Button variant="link" onClick={() => set({ timezone: browserTz })}>
              Use {browserTz.replaceAll("_", " ")}
            </Button>
          )}
        </div>
      </div>
      {save.isError && <Alert>{getErrorMessage(save.error)}</Alert>}
      <div className="flex items-center gap-3">
        <Button disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? "Saving…" : "Save preferences"}
        </Button>
        {done && !dirty && <SavedNote>Preferences saved</SavedNote>}
      </div>
    </SettingsSection>
  );
}

type NotificationKey = "revisionReminders" | "streakReminders";

export function NotificationsSection({ account }: { account: AccountOverview }) {
  return (
    <SettingsSection id="notifications" title="Notifications">
      <NotificationSwitch
        account={account}
        pref="revisionReminders"
        label="Revision reminders"
        description="One email when quick revisions are due, so you keep what you've learned."
      />
      <NotificationSwitch
        account={account}
        pref="streakReminders"
        label="Streak reminders"
        description="An evening email if you missed yesterday, so you never miss two days in a row."
      />
    </SettingsSection>
  );
}

function NotificationSwitch({
  account,
  pref,
  label,
  description,
}: {
  account: AccountOverview;
  pref: NotificationKey;
  label: string;
  description: string;
}) {
  const qc = useQueryClient();
  const on = account[pref];

  const toggle = useMutation({
    mutationFn: (next: boolean) => endpoints.account.setNotifications({ [pref]: next }),
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: queryKeys.account });
      const prev = qc.getQueryData<AccountOverview>(queryKeys.account);
      qc.setQueryData<AccountOverview>(queryKeys.account, (a) => (a ? { ...a, [pref]: next } : a));
      return { prev };
    },
    onError: (_e, _next, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.account, ctx.prev);
    },
  });

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span id={`${pref}-label`} className="text-[15px] font-semibold">
            {label}
          </span>
          <span id={`${pref}-desc`} className="text-sm text-muted">
            {description}
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={`${pref}-label`}
          aria-describedby={`${pref}-desc`}
          disabled={toggle.isPending}
          aria-busy={toggle.isPending || undefined}
          onClick={() => toggle.mutate(!on)}
          className={cn("relative h-7 w-12 flex-none rounded-full transition-colors disabled:opacity-70", on ? "bg-primary" : "bg-locked")}
        >
          <span
            className={cn(
              "absolute top-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-transform",
              on && "translate-x-5",
            )}
          >
            {toggle.isPending && <Spinner size="xs" className={on ? "text-primary" : "text-muted"} />}
          </span>
        </button>
      </div>
      {toggle.isError && <Alert>{getErrorMessage(toggle.error)}</Alert>}
    </>
  );
}

export function DataSection() {
  const download = useMutation({
    mutationFn: async () => {
      const blob = await endpoints.account.export();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `focuspath-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });

  return (
    <SettingsSection id="data" title="Your data" description="Download a copy of everything FocusPath stores about you: profile, roadmap, progress, submissions and tutor history, as JSON.">
      {download.isError && (
        <Alert>
          {isApiError(download.error) && download.error.status === 429
            ? "You've downloaded your data a few times today. Try again tomorrow."
            : getErrorMessage(download.error)}
        </Alert>
      )}
      <Button variant="outline" className="self-start" loading={download.isPending} onClick={() => download.mutate()}>
        {download.isPending ? "Preparing…" : "Download my data"}
      </Button>
    </SettingsSection>
  );
}
