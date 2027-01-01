import { useState } from "react";
import { CATEGORY_META } from "@/components/category-meta";
import { dayLabel, fmt } from "@/lib/format";
import { CATEGORY_KEYS, type ProfileDay } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const PAGE = 7;

export function ActivityHistory({ days }: { days: ProfileDay[] }) {
  const [showAll, setShowAll] = useState(false);
  const past = days.filter((day) => !day.future).reverse();
  const visible = showAll ? past : past.slice(0, PAGE);
  return (
    <div>
      <ol className="overflow-hidden rounded-sm border border-border bg-card ">
        {visible.map((day) => (
          <li key={day.date} data-testid="history-row" className="border-b border-border px-4 py-4 last:border-b-0 sm:px-5">
            <div className="min-w-0">
              <p className="font-display text-xl font-extrabold uppercase leading-none">{dayLabel(day.date)}</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                {day.logged ? (
                  <>
                    <span className="text-gold">{day.dayPoints} pts</span> earned that day
                  </>
                ) : (
                  "No entry yet"
                )}
              </p>
            </div>
            {day.logged ? (
              <dl className="mt-3 grid grid-cols-3 gap-2">
                {CATEGORY_KEYS.map((key) => {
                  const meta = CATEGORY_META[key];
                  const rank = day.ranks[key];
                  return (
                    <div key={key} className="min-w-0 rounded-sm bg-background/50 p-2.5">
                      <dt className={cn("truncate text-[0.6rem] font-bold uppercase tracking-wider", meta.text)}>{meta.label}</dt>
                      <dd className="mt-1 font-display text-xl font-extrabold tabular-nums leading-none">
                        {day.values[key] > 0 ? fmt(day.values[key]) : "–"}
                        <span className="mt-0.5 block font-sans text-[0.6rem] font-semibold text-muted-foreground sm:ml-1 sm:mt-0 sm:inline">{meta.unit}</span>
                      </dd>
                      <dd className="mt-1 truncate text-[0.65rem] font-semibold text-muted-foreground">
                        {rank === null ? "Not logged" : day.points[key] > 0 ? `P${rank} · ${day.points[key]} pts` : `P${rank} · no points`}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : null}
          </li>
        ))}
      </ol>
      {past.length > PAGE ? (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="mt-3 h-11 w-full rounded-sm border border-border text-sm font-bold text-foreground hover:bg-accent"
        >
          {showAll ? "Show fewer days" : `Show all ${past.length} days`}
        </button>
      ) : null}
    </div>
  );
}
