"use client";

import Link from "next/link";
import { formatMinutes } from "@focuspath/shared";
import { ArrowRight, Check, Flame } from "@/components/shared/icons";
import { Button } from "@/components/ui/button";
import type { ComebackAction, TodayView } from "@/lib/api";
import { cn } from "@/lib/utils/cn";

/**
 * The "never miss two days" prompt above today's focus. A missed day is fine; two in a row is
 * what we steer away from, so the day after a miss asks for one small piece of evidence.
 */
export function StreakNudge({
  streak,
  busy,
  onComeback,
}: {
  streak: TodayView["streak"];
  busy: boolean;
  onComeback: (action: ComebackAction) => void;
}) {
  if (streak.status === "done_today") {
    return (
      <p
        role="status"
        className="m-0 flex items-center gap-2 text-sm font-medium text-primary-ink"
      >
        <Check size={16} />
        Today counts. Your streak is safe at {streak.current} {streak.current === 1 ? "day" : "days"}.
      </p>
    );
  }

  if (streak.status === "keep_going") {
    return (
      <p role="status" className="m-0 flex items-center gap-2 text-sm text-ink-2">
        <Flame size={16} className="text-warning" />
        Pass a quiz, solve an exercise or explain a concept today to make it{" "}
        {streak.current + 1} days.
      </p>
    );
  }

  const missed = streak.status === "missed_one";
  const action = streak.comeback;
  return (
    <section
      aria-label={missed ? "Don't miss two days" : "Fresh start"}
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4",
        missed ? "border-warning bg-warning-soft" : "border-line bg-surface",
      )}
    >
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
        <h2
          className={cn("m-0 text-base font-bold", missed ? "text-warning-ink" : "text-ink")}
        >
          {missed ? "You missed yesterday. Don't miss twice." : "Fresh start today"}
        </h2>
        <p className="m-0 text-sm leading-normal text-ink-2">
          {missed
            ? action
              ? `One small task keeps you on track: ${action.title} (${formatMinutes(action.minutes)}).`
              : "One quiz, exercise or explanation today keeps you on track."
            : "One small piece of evidence today starts a new streak."}
        </p>
      </div>
      {missed && action ? (
        <Button
          variant="primary"
          className="rounded-md"
          disabled={busy}
          onClick={() => onComeback(action)}
        >
          Do the {formatMinutes(action.minutes)} task
          <ArrowRight />
        </Button>
      ) : missed ? (
        <Button asChild variant="outline-primary" className="rounded-md">
          <Link href="/roadmap">Pick today&apos;s focus</Link>
        </Button>
      ) : null}
    </section>
  );
}
