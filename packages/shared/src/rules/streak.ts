import { addDays, daysBetween } from "./dates";

export interface StreakState {
  current: number;
  longest: number;
  lastEvidenceDate: string | null;
}

/** A streak day is a day (learner's timezone) with at least one piece of meaningful evidence. */
export function applyEvidenceDay(state: StreakState, day: string): StreakState {
  if (state.lastEvidenceDate === day) return state;
  const continues = state.lastEvidenceDate !== null && addDays(state.lastEvidenceDate, 1) === day;
  const current = continues ? state.current + 1 : 1;
  return { current, longest: Math.max(state.longest, current), lastEvidenceDate: day };
}

/** What to show today: a streak survives until the end of the day after its last evidence. */
export function visibleStreak(state: StreakState, today: string): number {
  if (!state.lastEvidenceDate) return 0;
  if (state.lastEvidenceDate === today || addDays(state.lastEvidenceDate, 1) === today) {
    return state.current;
  }
  return 0;
}

/**
 * Where the learner stands against the "never miss two days" rule.
 * - done_today: evidence already recorded today
 * - keep_going: last evidence yesterday; today extends the streak
 * - missed_one: yesterday was missed; today is the day not to miss twice
 * - lapsed: two or more days missed (or never started)
 */
export type StreakStatus = "done_today" | "keep_going" | "missed_one" | "lapsed";

export function streakStatus(state: Pick<StreakState, "lastEvidenceDate">, today: string): StreakStatus {
  if (!state.lastEvidenceDate) return "lapsed";
  const gap = daysBetween(state.lastEvidenceDate, today);
  if (gap <= 0) return "done_today";
  if (gap === 1) return "keep_going";
  if (gap === 2) return "missed_one";
  return "lapsed";
}

export interface TwoDayChain {
  /** Days spanned (first to last active day) by the current run with no two-day gap; 0 if broken. */
  current: number;
  longest: number;
}

/**
 * Runs of activity where the learner never missed two days in a row.
 * A run's length is the number of calendar days from its first to its last active day.
 * The current run is still alive while the last active day is at most two days ago.
 */
export function twoDayChain(days: readonly string[], today: string): TwoDayChain {
  const sorted = [...new Set(days)].filter((d) => d <= today).sort();
  if (sorted.length === 0) return { current: 0, longest: 0 };
  let longest = 0;
  let runStart = sorted[0]!;
  let prev = sorted[0]!;
  for (const day of sorted.slice(1)) {
    if (daysBetween(prev, day) > 2) {
      longest = Math.max(longest, daysBetween(runStart, prev) + 1);
      runStart = day;
    }
    prev = day;
  }
  const last = daysBetween(runStart, prev) + 1;
  longest = Math.max(longest, last);
  const alive = daysBetween(prev, today) <= 2;
  return { current: alive ? last : 0, longest };
}

export interface CalendarDay {
  date: string;
  active: boolean;
}

/** The last `n` days ending today, oldest first. */
export function calendarStrip(days: readonly string[], today: string, n = 30): CalendarDay[] {
  const set = new Set(days);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - (n - 1));
    return { date, active: set.has(date) };
  });
}

/** Local hour from which the "don't miss two days" email may go out. */
export const STREAK_NUDGE_HOUR = 18;

/**
 * Send the evening streak-saver email? Only on the day after a miss (so today is the day not to
 * miss twice), only once that day, only from the evening on, and only if the learner opted in.
 */
export function shouldNudge(
  input: { enabled: boolean; lastEvidenceDate: string | null; nudgedOn: string | null },
  today: string,
  hour: number,
): boolean {
  return (
    input.enabled &&
    hour >= STREAK_NUDGE_HOUR &&
    input.nudgedOn !== today &&
    streakStatus(input, today) === "missed_one"
  );
}
