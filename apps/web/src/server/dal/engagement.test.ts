import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { activityDays, streaks, users } from "@focuspath/db";
import { addDays, localDate } from "@focuspath/shared";
import { db } from "@/server/infra/db";
import { getStreakHistory, recordEvidenceDay } from "./engagement";

// Integration test: runs against TEST_DATABASE_URL (see src/test/setup.ts).
const TZ = "Asia/Colombo";
const created: string[] = [];

async function makeUser() {
  const id = `test-${randomUUID()}`;
  await db().insert(users).values({ id, name: "Test", email: `${id}@example.com`, emailVerified: true });
  created.push(id);
  return id;
}

describe.skipIf(!process.env.TEST_DATABASE_URL)("engagement DAL: streak history", () => {
  afterAll(async () => {
    if (created.length) await db().delete(users).where(inArray(users.id, created));
  });

  it("records one activity day per local day, however much evidence lands", async () => {
    const userId = await makeUser();
    await recordEvidenceDay(db(), userId, TZ);
    await recordEvidenceDay(db(), userId, TZ);
    const rows = await db().select().from(activityDays).where(eq(activityDays.userId, userId));
    expect(rows.map((r) => r.day)).toEqual([localDate(new Date(), TZ)]);

    const h = await getStreakHistory(userId, TZ);
    expect(h).toMatchObject({ current: 1, longest: 1, status: "done_today", chain: { current: 1, longest: 1 } });
    expect(h.calendar).toHaveLength(30);
    expect(h.calendar.at(-1)).toEqual({ date: localDate(new Date(), TZ), active: true });
  });

  it("reports the day after a miss as the one not to miss twice", async () => {
    const userId = await makeUser();
    const today = localDate(new Date(), TZ);
    const days = [addDays(today, -4), addDays(today, -3), addDays(today, -2)];
    await db().insert(activityDays).values(days.map((day) => ({ userId, day })));
    await db().insert(streaks).values({ userId, current: 3, longest: 3, lastEvidenceDate: days[2] });

    const h = await getStreakHistory(userId, TZ);
    // The strict streak is gone, but the "never missed two days" run is still alive today.
    expect(h).toMatchObject({ current: 0, longest: 3, status: "missed_one", chain: { current: 3, longest: 3 } });
    expect(h.calendar.slice(-5).map((d) => d.active)).toEqual([true, true, true, false, false]);
  });
});
