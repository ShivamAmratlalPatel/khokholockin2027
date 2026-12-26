import { useServerFn } from "@tanstack/react-start";
import { summariseStats } from "@/lib/admin";
import { adminStatisticsFn } from "@/lib/admin.functions";
import { dayLabel, fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { card, heading, LoadState, useAdminQuery } from "./shared";

export function StatsTab() {
  const loadStats = useServerFn(adminStatisticsFn);
  const query = useAdminQuery(["statistics"], () => loadStats());
  const stats = query.data?.stats;
  const month = stats ? summariseStats(stats.daily) : null;

  return (
    <div className="space-y-4">
      <section aria-labelledby="month-heading" className={card}>
        <h2 id="month-heading" className={heading}>January so far</h2>
        <p className="mt-1 text-xs text-muted-foreground">Added up from every saved result.</p>
        <LoadState pending={query.isPending} failed={query.isError} />
        {stats && month ? (
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Participants" value={fmt(stats.participants)} note={`${fmt(stats.activeParticipants)} approved and active`} />
            <Stat label="Have logged" value={fmt(stats.peopleLogged)} note="at least one day" />
            <Stat label="Results saved" value={fmt(month.submissions)} note={`over ${month.daysWithResults} ${month.daysWithResults === 1 ? "day" : "days"}`} />
            <Stat label="Busiest day" value={month.busiest ? dayLabel(month.busiest.date) : "—"} note={month.busiest ? `${fmt(month.busiest.submissions)} ${month.busiest.submissions === 1 ? "result" : "results"}` : "no results yet"} />
            <Stat label="Steps" value={fmt(month.steps)} note={`${fmt(month.average.steps)} per result`} tone="text-steps" />
            <Stat label="Cardio minutes" value={fmt(month.cardio)} note={`${fmt(month.average.cardio)} per result`} tone="text-cardio" />
            <Stat label="Reps" value={fmt(month.lifts)} note={`${fmt(month.average.lifts)} per result`} tone="text-lifts" />
          </dl>
        ) : null}
      </section>

      <section aria-labelledby="daily-heading" className={card}>
        <h2 id="daily-heading" className={heading}>Day by day</h2>
        {stats && stats.daily.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No results have been saved yet.</p> : null}
        {stats && stats.daily.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-sm border border-border">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-bold">Day</th>
                  <th scope="col" className="px-3 py-2 text-right font-bold">Results</th>
                  <th scope="col" className="px-3 py-2 text-right font-bold">Steps</th>
                  <th scope="col" className="px-3 py-2 text-right font-bold">Cardio min</th>
                  <th scope="col" className="px-3 py-2 text-right font-bold">Reps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...stats.daily].reverse().map((day) => (
                  <tr key={day.date} data-testid="stats-day">
                    <th scope="row" className="whitespace-nowrap px-3 py-2 font-bold">{dayLabel(day.date)}</th>
                    <td className="px-3 py-2 text-right">{fmt(day.submissions)}</td>
                    <td className="px-3 py-2 text-right">{fmt(day.steps)}</td>
                    <td className="px-3 py-2 text-right">{fmt(day.cardio)}</td>
                    <td className="px-3 py-2 text-right">{fmt(day.lifts)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note: string; tone?: string }) {
  return (
    <div className="min-w-0 border-l-2 border-primary-glow py-2 pl-3">
      <dt className="truncate text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 truncate font-display text-3xl font-extrabold leading-none", tone)}>{value}</dd>
      <dd className="mt-1 truncate text-xs text-muted-foreground">{note}</dd>
    </div>
  );
}
