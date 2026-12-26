import { and, asc, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import { goals, learnerProfiles, revisionItems, streaks, users, type Database } from "@focuspath/db";
import { addDays, localDate, localHour, shouldNudge } from "@focuspath/shared";
import type { Mailer } from "../mailer";

/**
 * "Never miss two days": in the learner's evening on the day after a missed day, one email
 * asking for a single small piece of evidence today. At most one per learner per local day.
 */
export async function sendStreakNudges(db: Database, mailer: Mailer, now = new Date()): Promise<number> {
  // Wide UTC window (any timezone's "two days ago" falls inside it); the exact check is per learner.
  const utcToday = now.toISOString().slice(0, 10);
  const candidates = await db
    .select({
      userId: users.id,
      email: users.email,
      name: users.name,
      enabled: users.streakReminders,
      timezone: learnerProfiles.timezone,
      current: streaks.current,
      lastEvidenceDate: streaks.lastEvidenceDate,
      nudgedOn: streaks.nudgedOn,
    })
    .from(streaks)
    .innerJoin(users, eq(users.id, streaks.userId))
    .leftJoin(learnerProfiles, eq(learnerProfiles.userId, streaks.userId))
    .where(
      and(
        eq(users.streakReminders, true),
        gte(streaks.lastEvidenceDate, addDays(utcToday, -3)),
        lte(streaks.lastEvidenceDate, addDays(utcToday, -1)),
        // Only learners still working towards a goal.
        sql`exists (select 1 from ${goals} where ${goals.userId} = ${users.id} and ${goals.status} = 'active')`,
      ),
    )
    .limit(500);

  let sent = 0;
  for (const c of candidates) {
    const tz = c.timezone ?? "UTC";
    const today = localDate(now, tz);
    if (!shouldNudge(c, today, localHour(now, tz))) continue;

    // Claim today's nudge first so overlapping scans can't send it twice.
    const claimed = await db
      .update(streaks)
      .set({ nudgedOn: today })
      .where(
        and(
          eq(streaks.userId, c.userId),
          or(isNull(streaks.nudgedOn), sql`${streaks.nudgedOn} <> ${today}`),
        ),
      )
      .returning({ userId: streaks.userId });
    if (!claimed.length) continue;

    const [quick] = await db
      .select({ title: revisionItems.title, minutes: revisionItems.minutes })
      .from(revisionItems)
      .where(
        and(
          eq(revisionItems.userId, c.userId),
          isNull(revisionItems.completedAt),
          lte(revisionItems.dueAt, now),
        ),
      )
      .orderBy(asc(revisionItems.minutes))
      .limit(1);

    try {
      await mailer.sendStreakNudge(c.email, c.name, { lostStreak: c.current, quickTask: quick ?? null });
      sent++;
    } catch (err) {
      // Release the claim so the next scan can retry this evening; keep going for everyone else.
      await db.update(streaks).set({ nudgedOn: c.nudgedOn }).where(eq(streaks.userId, c.userId));
      console.error(`streak nudge for ${c.userId} failed:`, (err as Error).message);
    }
  }
  return sent;
}
