import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, goals, learnerProfiles, streaks, users, type Database } from "@focuspath/db";
import { loadRootEnv } from "../config";
import type { Mailer, StreakNudgeInfo } from "../mailer";
import { sendStreakNudges } from "./streak-nudges";

// Integration test: runs against TEST_DATABASE_URL from the root .env.
loadRootEnv();
const url = process.env.TEST_DATABASE_URL;

// 13:00 UTC is 18:30 in Colombo (+05:30): evening there on 2026-11-05.
const EVENING = new Date("2026-11-05T13:00:00Z");
const AFTERNOON = new Date("2026-11-05T11:00:00Z"); // 16:30 in Colombo

function fakeMailer(fail = false) {
  const sent: { to: string; info: StreakNudgeInfo }[] = [];
  const mailer: Mailer = {
    async sendRevisionReminder() {},
    async sendStreakNudge(to, _name, info) {
      if (fail) throw new Error("smtp down");
      sent.push({ to, info });
    },
  };
  return { mailer, sent };
}

describe.skipIf(!url)("sendStreakNudges", () => {
  let db: Database;
  let close: () => Promise<void>;
  const created: string[] = [];

  async function learner(opts: { lastEvidenceDate: string; streakReminders?: boolean; current?: number }) {
    const id = `test-${randomUUID()}`;
    await db.insert(users).values({
      id,
      name: "Sam Learner",
      email: `${id}@example.com`,
      emailVerified: true,
      streakReminders: opts.streakReminders ?? true,
    });
    await db.insert(learnerProfiles).values({
      userId: id,
      level: "beginner",
      dailyMinutes: 30,
      targetMonths: 3,
      struggle: "inconsistency",
      timezone: "Asia/Colombo",
    });
    await db.insert(goals).values({ userId: id, title: "Learn SQL" });
    await db.insert(streaks).values({
      userId: id,
      current: opts.current ?? 4,
      longest: 4,
      lastEvidenceDate: opts.lastEvidenceDate,
    });
    created.push(id);
    return `${id}@example.com`;
  }

  beforeAll(() => {
    ({ db, close } = createDb(url!, { max: 2 }));
  });
  afterAll(async () => {
    if (created.length) await db.delete(users).where(inArray(users.id, created));
    await close();
  });

  it("emails a learner who missed yesterday, once, in their evening", async () => {
    const missed = await learner({ lastEvidenceDate: "2026-11-03", current: 4 });
    const workedYesterday = await learner({ lastEvidenceDate: "2026-11-04" });
    const lapsed = await learner({ lastEvidenceDate: "2026-11-02" });
    const optedOut = await learner({ lastEvidenceDate: "2026-11-03", streakReminders: false });
    const mine = (s: { to: string }[]) =>
      s.filter((x) => [missed, workedYesterday, lapsed, optedOut].includes(x.to));

    const early = fakeMailer();
    await sendStreakNudges(db, early.mailer, AFTERNOON);
    expect(mine(early.sent)).toEqual([]);

    const evening = fakeMailer();
    await sendStreakNudges(db, evening.mailer, EVENING);
    expect(mine(evening.sent)).toEqual([
      { to: missed, info: { lostStreak: 4, quickTask: null } },
    ]);

    const again = fakeMailer();
    await sendStreakNudges(db, again.mailer, new Date(EVENING.getTime() + 3_600_000));
    expect(mine(again.sent)).toEqual([]);
  });

  it("releases the claim when sending fails, so a later scan retries", async () => {
    const to = await learner({ lastEvidenceDate: "2026-11-03" });
    const userId = created.at(-1)!;

    await sendStreakNudges(db, fakeMailer(true).mailer, EVENING);
    const [row] = await db.select().from(streaks).where(eq(streaks.userId, userId));
    expect(row?.nudgedOn).toBeNull();

    const retry = fakeMailer();
    await sendStreakNudges(db, retry.mailer, EVENING);
    expect(retry.sent.map((s) => s.to)).toContain(to);
  });
});
