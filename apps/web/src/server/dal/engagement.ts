import "server-only";
import { asc, eq, sum } from "drizzle-orm";
import { activityDays, streaks, xpEvents, type DbExecutor } from "@focuspath/db";
import {
  XP_RULES,
  applyEvidenceDay,
  calendarStrip,
  localDate,
  streakStatus,
  twoDayChain,
  visibleStreak,
  type XpSource,
} from "@focuspath/shared";
import { db } from "@/server/infra/db";

/**
 * Award XP for one piece of meaningful evidence. `sourceId` makes it idempotent: the same
 * evidence can never pay twice. Any award also counts the day toward the streak.
 */
export async function awardXp(
  tx: DbExecutor,
  userId: string,
  source: XpSource,
  sourceId: string,
  timezone: string,
): Promise<number> {
  const amount = XP_RULES[source];
  const inserted = await tx
    .insert(xpEvents)
    .values({ userId, amount, sourceType: source, sourceId })
    .onConflictDoNothing()
    .returning({ id: xpEvents.id });
  if (!inserted.length) return 0;
  await recordEvidenceDay(tx, userId, timezone);
  return amount;
}

export async function recordEvidenceDay(tx: DbExecutor, userId: string, timezone: string) {
  const day = localDate(new Date(), timezone);
  await tx.insert(activityDays).values({ userId, day }).onConflictDoNothing();
  const [s] = await tx.select().from(streaks).where(eq(streaks.userId, userId));
  const next = applyEvidenceDay(
    {
      current: s?.current ?? 0,
      longest: s?.longest ?? 0,
      lastEvidenceDate: s?.lastEvidenceDate ?? null,
    },
    day,
  );
  await tx
    .insert(streaks)
    .values({ userId, ...next })
    .onConflictDoUpdate({ target: streaks.userId, set: next });
}

export async function totalXp(userId: string): Promise<number> {
  const [r] = await db()
    .select({ total: sum(xpEvents.amount) })
    .from(xpEvents)
    .where(eq(xpEvents.userId, userId));
  return Number(r?.total ?? 0);
}

export async function getStreak(userId: string, executor: DbExecutor = db()) {
  const [s] = await executor.select().from(streaks).where(eq(streaks.userId, userId));
  return {
    current: s?.current ?? 0,
    longest: s?.longest ?? 0,
    lastEvidenceDate: s?.lastEvidenceDate ?? null,
  };
}

/** Days shown in the streak calendar. */
const CALENDAR_DAYS = 30;

/**
 * The learner's streak against the "never miss two days" rule: the strict streak, where today
 * stands, the run of days with no two-day gap, and the recent calendar.
 */
export async function getStreakHistory(
  userId: string,
  timezone: string,
  executor: DbExecutor = db(),
) {
  const today = localDate(new Date(), timezone);
  const [state, rows] = await Promise.all([
    getStreak(userId, executor),
    executor
      .select({ day: activityDays.day })
      .from(activityDays)
      .where(eq(activityDays.userId, userId))
      .orderBy(asc(activityDays.day)),
  ]);
  const days = rows.map((r) => r.day);
  return {
    current: visibleStreak(state, today),
    longest: state.longest,
    status: streakStatus(state, today),
    chain: twoDayChain(days, today),
    calendar: calendarStrip(days, today, CALENDAR_DAYS),
  };
}
export type StreakHistory = Awaited<ReturnType<typeof getStreakHistory>>;
