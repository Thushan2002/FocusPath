import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MASTERY } from "@focuspath/shared";
import { StreakHistory } from "@/components/progress/streak-history";
import { StatusBadge } from "@/components/shared/status";
import { paths } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { latestAttemptIdsByConcept } from "@/server/dal/assessment";
import { getStreakHistory } from "@/server/dal/engagement";
import { getLearnerSettings } from "@/server/dal/profile";
import { getRoadmapView } from "@/server/dal/roadmap";

export const metadata: Metadata = { title: "Progress" };

/** Streak history, then the mastery estimate per concept with a link to the latest results. */
export default async function ProgressPage() {
  const user = await requireUser();
  const view = await getRoadmapView(user.id);
  if (!view) redirect(paths.roadmapGenerating());
  const [latest, settings] = await Promise.all([
    latestAttemptIdsByConcept(user.id),
    getLearnerSettings(user.id),
  ]);
  const streak = await getStreakHistory(user.id, settings.timezone);

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <span className="eyebrow text-primary-ink">Progress</span>
        <h1 className="m-0 text-[30px] font-bold tracking-[-0.02em]">{view.goal.title}</h1>
        <p className="m-0 text-[15px] text-muted">
          {view.totals.mastered} of {view.totals.concepts} concepts above the {MASTERY.passMark}% line. Estimates, not grades.
        </p>
      </header>
      <StreakHistory history={streak} />
      {view.modules.map((m) => (
        <section key={m.id} className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6">
          <h2 className="m-0 text-lg font-bold">
            {m.position + 1}. {m.title}
          </h2>
          {m.concepts.map((c) => {
            const href = latest.get(c.id);
            return (
              <div key={c.id} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {href ? (
                    <Link href={`/results/${href}`} className="text-[15px] font-semibold">
                      {c.title}
                    </Link>
                  ) : (
                    <span className="text-[15px] font-semibold">{c.title}</span>
                  )}
                  <span className="flex items-center gap-2.5">
                    <StatusBadge status={c.status} />
                    <span className="min-w-11 text-right text-[15px] font-bold">{c.mastery === null ? "—" : `${Math.round(c.mastery)}%`}</span>
                  </span>
                </div>
                <div className="relative h-2.5 rounded-[5px] bg-line-soft" aria-hidden="true">
                  <div className="h-2.5 rounded-[5px]" style={{ width: `${c.mastery ?? 0}%`, background: (c.mastery ?? 0) < MASTERY.passMark ? "var(--color-warning)" : "var(--color-primary)" }} />
                  <div className="absolute -top-[3px] h-4 w-0.5 bg-muted" style={{ left: `${MASTERY.passMark}%` }} />
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
