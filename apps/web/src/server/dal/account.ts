import "server-only";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { and, eq, isNull, lte, ne, or, sql } from "drizzle-orm";
import {
  accounts,
  assessmentAttempts,
  assessments,
  conceptMastery,
  dailyPlans,
  dailyTasks,
  exerciseSubmissions,
  exercises,
  explanations,
  focusEvents,
  goals,
  hintRequests,
  learnerProfiles,
  recommendations,
  revisionItems,
  roadmaps,
  streaks,
  activityDays,
  studySessions,
  tutorMessages,
  userAchievements,
  users,
  xpEvents,
} from "@focuspath/db";
import {
  nextUsernameChangeAt,
  USERNAME_COOLDOWN_DAYS,
  type NotificationPrefs,
} from "@focuspath/shared";
import { AppError, conflict, notFound } from "@/lib/errors";
import { db } from "@/server/infra/db";

export interface AccountOverview {
  name: string;
  email: string;
  emailVerified: boolean;
  username: string | null;
  /** ISO time the username unlocks again; null when it can be changed now. */
  usernameLockedUntil: string | null;
  revisionReminders: boolean;
  streakReminders: boolean;
  /** Has an email+password login (vs. only Google). Decides change vs. set password. */
  hasPassword: boolean;
  /** Linked sign-in methods, e.g. ["credential", "google"]. */
  providers: string[];
  createdAt: string;
}

export async function getAccountOverview(userId: string): Promise<AccountOverview> {
  const [u] = await db().select().from(users).where(eq(users.id, userId));
  if (!u) throw notFound("Account not found");
  const linked = await db()
    .select({ providerId: accounts.providerId })
    .from(accounts)
    .where(eq(accounts.userId, userId));
  const providers = [...new Set(linked.map((a) => a.providerId))];
  return {
    name: u.name,
    email: u.email,
    emailVerified: u.emailVerified,
    username: u.username,
    usernameLockedUntil: nextUsernameChangeAt(u.usernameChangedAt)?.toISOString() ?? null,
    revisionReminders: u.revisionReminders,
    streakReminders: u.streakReminders,
    hasPassword: providers.includes("credential"),
    providers,
    createdAt: u.createdAt.toISOString(),
  };
}

/** `username` must already be validated and normalised (`UsernameSchema`). */
export async function isUsernameAvailable(userId: string, username: string): Promise<boolean> {
  const [taken] = await db()
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.username, username), ne(users.id, userId)))
    .limit(1);
  return !taken;
}

/**
 * Sets the username, at most once per cooldown window. One conditional UPDATE does the check
 * and the write, so two concurrent requests can't both slip through; the unique constraint
 * settles races between users for the same name.
 */
export async function changeUsername(userId: string, username: string): Promise<AccountOverview> {
  let updated: { id: string }[];
  try {
    updated = await db()
      .update(users)
      .set({ username, usernameChangedAt: sql`now()` })
      .where(
        and(
          eq(users.id, userId),
          // Re-submitting the current name is a no-op and doesn't restart the cooldown.
          sql`${users.username} is distinct from ${username}`,
          or(
            isNull(users.usernameChangedAt),
            lte(users.usernameChangedAt, sql`now() - make_interval(days => ${USERNAME_COOLDOWN_DAYS})`),
          ),
        ),
      )
      .returning({ id: users.id });
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict("That username is taken");
    throw err;
  }

  const overview = await getAccountOverview(userId);
  if (updated.length === 0 && overview.username !== username) {
    const until = overview.usernameLockedUntil;
    if (!until) throw conflict("Couldn't change your username. Please try again.");
    const date = new Date(until).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
    throw new AppError(409, `You can change your username again on ${date}.`, { lockedUntil: until });
  }
  return overview;
}

export async function setNotificationPrefs(userId: string, prefs: NotificationPrefs) {
  const set: Partial<Record<keyof NotificationPrefs, boolean>> = {};
  if (prefs.revisionReminders !== undefined) set.revisionReminders = prefs.revisionReminders;
  if (prefs.streakReminders !== undefined) set.streakReminders = prefs.streakReminders;
  const [u] = await db()
    .update(users)
    .set(set)
    .where(eq(users.id, userId))
    .returning({ revisionReminders: users.revisionReminders, streakReminders: users.streakReminders });
  if (!u) throw notFound("Account not found");
  return u;
}

/**
 * Everything we hold about the user, for a data-portability download. Secrets (password
 * hashes, OAuth/session tokens) are never included. One read-only snapshot so the parts agree.
 */
export async function exportUserData(userId: string) {
  return db().transaction(
    async (tx) => {
      const mine = (t: { userId: AnyPgColumn }) => eq(t.userId, userId);
      const [user] = await tx
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          emailVerified: users.emailVerified,
          username: users.username,
          usernameChangedAt: users.usernameChangedAt,
          revisionReminders: users.revisionReminders,
          streakReminders: users.streakReminders,
          image: users.image,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        })
        .from(users)
        .where(eq(users.id, userId));
      if (!user) throw notFound("Account not found");

      const [
        signInMethods,
        learnerProfile,
        goalRows,
        roadmapRows,
        dailyPlanRows,
        dailyTaskRows,
        studySessionRows,
        assessmentRows,
        attemptRows,
        exerciseRows,
        submissionRows,
        hintRows,
        explanationRows,
        tutorRows,
        masteryRows,
        revisionRows,
        recommendationRows,
        xpRows,
        streakRows,
        activityDayRows,
        achievementRows,
        focusEventRows,
      ] = await Promise.all([
        tx
          .select({ provider: accounts.providerId, createdAt: accounts.createdAt })
          .from(accounts)
          .where(mine(accounts)),
        tx.select().from(learnerProfiles).where(mine(learnerProfiles)),
        tx.select().from(goals).where(mine(goals)),
        tx.select().from(roadmaps).where(mine(roadmaps)),
        tx.select().from(dailyPlans).where(mine(dailyPlans)),
        tx.select().from(dailyTasks).where(mine(dailyTasks)),
        tx.select().from(studySessions).where(mine(studySessions)),
        tx.select().from(assessments).where(mine(assessments)),
        tx.select().from(assessmentAttempts).where(mine(assessmentAttempts)),
        tx.select().from(exercises).where(mine(exercises)),
        tx.select().from(exerciseSubmissions).where(mine(exerciseSubmissions)),
        tx.select().from(hintRequests).where(mine(hintRequests)),
        tx.select().from(explanations).where(mine(explanations)),
        tx.select().from(tutorMessages).where(mine(tutorMessages)),
        tx.select().from(conceptMastery).where(mine(conceptMastery)),
        tx.select().from(revisionItems).where(mine(revisionItems)),
        tx.select().from(recommendations).where(mine(recommendations)),
        tx.select().from(xpEvents).where(mine(xpEvents)),
        tx.select().from(streaks).where(mine(streaks)),
        tx.select().from(activityDays).where(mine(activityDays)),
        tx.select().from(userAchievements).where(mine(userAchievements)),
        tx.select().from(focusEvents).where(mine(focusEvents)),
      ]);

      return {
        format: "focuspath-export",
        version: 1,
        exportedAt: new Date().toISOString(),
        user,
        signInMethods,
        learnerProfile: learnerProfile[0] ?? null,
        goals: goalRows,
        roadmaps: roadmapRows,
        dailyPlans: dailyPlanRows,
        dailyTasks: dailyTaskRows,
        studySessions: studySessionRows,
        assessments: assessmentRows,
        assessmentAttempts: attemptRows,
        exercises: exerciseRows,
        exerciseSubmissions: submissionRows,
        hintRequests: hintRows,
        explanations: explanationRows,
        tutorMessages: tutorRows,
        conceptMastery: masteryRows,
        revisionItems: revisionRows,
        recommendations: recommendationRows,
        xpEvents: xpRows,
        streak: streakRows[0] ?? null,
        activityDays: activityDayRows,
        achievements: achievementRows,
        focusEvents: focusEventRows,
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

/** Postgres 23505, whether thrown directly or wrapped by drizzle. */
function isUniqueViolation(err: unknown): boolean {
  for (let e: unknown = err, i = 0; e && i < 3; e = (e as { cause?: unknown }).cause, i++) {
    if ((e as { code?: unknown }).code === "23505") return true;
  }
  return false;
}
