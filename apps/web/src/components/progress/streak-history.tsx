import { Flame } from "@/components/shared/icons";
import type { StreakHistory as StreakHistoryView } from "@/lib/api";
import { cn } from "@/lib/utils/cn";

const dayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** Last 30 days of evidence, the strict streak, and the "never missed two days" run. */
export function StreakHistory({ history }: { history: StreakHistoryView }) {
  const today = history.calendar.at(-1)?.date;
  const activeCount = history.calendar.filter((d) => d.active).length;
  const stats: [number, string][] = [
    [history.current, "current streak"],
    [history.longest, "longest streak"],
    [history.chain.current, "days without missing two"],
    [history.chain.longest, "best without missing two"],
  ];

  return (
    <section
      id="streak"
      aria-labelledby="streak-title"
      className="flex scroll-mt-6 flex-col gap-4 rounded-3xl border border-line bg-surface p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="streak-title" className="m-0 flex items-center gap-2 text-lg font-bold">
          <Flame className="text-warning" />
          Streak
        </h2>
        <span className="text-[13px] text-muted">
          {activeCount} of {history.calendar.length} days with evidence
        </span>
      </div>

      <ol
        aria-label="Last 30 days"
        className="m-0 grid list-none grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 p-0 sm:grid-cols-[repeat(30,minmax(0,1fr))]"
      >
        {history.calendar.map((d) => {
          const label = `${dayLabel.format(new Date(`${d.date}T00:00:00Z`))}: ${d.active ? "evidence" : "no evidence"}`;
          return (
            <li
              key={d.date}
              title={label}
              aria-label={label}
              data-active={d.active || undefined}
              className={cn(
                "aspect-square rounded-[4px]",
                d.active ? "bg-primary" : "bg-line-soft",
                d.date === today && "outline-2 outline-offset-1 outline-ink",
              )}
            />
          );
        })}
      </ol>

      <div className="grid grid-cols-2 gap-3 border-t border-line-soft pt-3 sm:grid-cols-4">
        {stats.map(([n, label]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-xl font-bold">
              {n} {n === 1 ? "day" : "days"}
            </span>
            <span className="text-xs text-muted">{label}</span>
          </div>
        ))}
      </div>
      <p className="m-0 text-[13px] text-muted">
        A day counts when you pass a quiz, solve an exercise or have an explanation accepted.
        Missing one day happens. Try never to miss two in a row.
      </p>
    </section>
  );
}
