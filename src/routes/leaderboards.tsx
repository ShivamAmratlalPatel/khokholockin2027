import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronRight,
  Crown,
  Dumbbell,
  Footprints,
  HeartPulse,
  Info,
  Medal,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { POINTS_SCALE, pointsFor } from "@/lib/challenge";
import {
  CATEGORY_LABELS,
  CATEGORY_UNITS,
  CHALLENGE_MONTH,
  MAX_DATE,
  MIN_DATE,
  buildLeaderboard,
  formatLondonDate,
  formatWeekRange,
  getMonday,
  normaliseCategory,
  normaliseDate,
  normaliseMonth,
  normaliseView,
  normaliseWeek,
  type LeaderboardCategory,
  type LeaderboardRow,
  type LeaderboardView,
} from "@/lib/leaderboards";
import { resultsQuery } from "@/lib/activity-store";
import { CLUB_NAME, compact, fmt, initials } from "@/lib/format";
import type { CategoryKey } from "@/lib/placeholder-data";
import { rosterQuery } from "@/lib/roster";

const TITLE = "Leaderboards — KHO KHO LOCK IN 2027";
const DESCRIPTION =
  "Overall, daily, weekly and monthly standings for steps, cardio and weightlifting, with F1-style points and London-time Monday–Sunday weeks.";

const searchSchema = z.object({
  view: z.string().optional(),
  category: z.string().optional(),
  date: z.string().optional(),
  week: z.string().optional(),
  month: z.string().optional(),
});

export const Route = createFileRoute("/leaderboards")({
  validateSearch: searchSchema,
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(rosterQuery),
      context.queryClient.ensureQueryData(resultsQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LeaderboardsPage,
  errorComponent: LeaderboardsError,
  notFoundComponent: LeaderboardsNotFound,
});

function LeaderboardsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 text-sm">
      <p className="text-destructive">The leaderboards didn't load.</p>
      <button
        type="button"
        className="mt-2 font-bold text-primary-glow underline"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </main>
  );
}

function LeaderboardsNotFound() {
  return <main className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">This leaderboard doesn't exist.</main>;
}

const VIEWS: ReadonlyArray<{ key: LeaderboardView; label: string }> = [
  { key: "overall", label: "Overall" },
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
];

const CATEGORIES: ReadonlyArray<{
  key: LeaderboardCategory;
  label: string;
  icon: LucideIcon;
  text: string;
  tint: string;
}> = [
  { key: "all", label: "All categories", icon: Trophy, text: "text-gold", tint: "bg-gold/15" },
  { key: "steps", label: "Steps", icon: Footprints, text: "text-steps", tint: "bg-steps/15" },
  { key: "cardio", label: "Cardio", icon: HeartPulse, text: "text-cardio", tint: "bg-cardio/15" },
  { key: "lifts", label: "Weightlifting", icon: Dumbbell, text: "text-lifts", tint: "bg-lifts/15" },
];

function LeaderboardsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const view = normaliseView(search.view);
  const category = normaliseCategory(search.category);
  const { data: athletes } = useSuspenseQuery(rosterQuery);
  const { data: results } = useSuspenseQuery(resultsQuery);
  const { today, entries } = results;
  const date = normaliseDate(search.date, today);
  const week = normaliseWeek(search.week ?? date, today);
  const month = normaliseMonth(search.month);
  const currentSearch = { view, category, date, week, month };
  const rows = buildLeaderboard({
    athletes,
    entries,
    view,
    category,
    date,
    week,
    month,
  });
  const totalPoints = rows.reduce((sum, row) => sum + row.points, 0);
  const athleteDays = rows.reduce((sum, row) => sum + row.daysLogged, 0);
  const selectedCategory = CATEGORIES.find((item) => item.key === category) ?? CATEGORIES[0];

  const updateSearch = (changes: Partial<typeof currentSearch>) => {
    navigate({ to: ".", search: (previous) => ({ ...previous, ...changes }) });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8 lg:px-6">
      <header className="relative min-w-0 border-b border-border pb-5">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary-glow">The championship</p>
          <h1 className="mt-1 font-display text-[2.65rem] font-extrabold uppercase leading-none sm:text-7xl">
            Leaderboards<span className="text-gold">.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Every day counts. Follow the points race across both clubs and all three disciplines.
          </p>
        </div>
        <span className="mt-3 inline-block border-l-2 border-gold pl-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:absolute sm:right-0 sm:top-0 sm:mt-1">
          Manchester roster
        </span>
      </header>

      <section aria-label="Leaderboard controls" className="mt-6 rounded-sm border border-border bg-card p-3  sm:p-4">
        <nav aria-label="Leaderboard period" className="grid grid-cols-4 gap-1 rounded-sm bg-background/70 p-1">
          {VIEWS.map((item) => (
            <Link
              key={item.key}
              to="/leaderboards"
              search={{ ...currentSearch, view: item.key }}
              aria-current={view === item.key ? "page" : undefined}
              className={cn(
                "rounded-sm px-2 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground sm:text-sm",
                view === item.key && "bg-primary-gradient text-primary-foreground ",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Category filter">
          {CATEGORIES.map((item) => {
            const Icon = item.icon;
            const active = category === item.key;
            return (
              <Link
                key={item.key}
                to="/leaderboards"
                search={{ ...currentSearch, category: item.key }}
                aria-pressed={active}
                className={cn(
                  "inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-sm border px-2 text-sm font-semibold transition-colors",
                  active
                    ? cn("border-transparent", item.tint, item.text)
                    : "border-border bg-background/40 text-muted-foreground hover:border-primary-glow/50 hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </div>

        <PeriodControls
          view={view}
          date={date}
          week={week}
          month={month}
          onChange={updateSearch}
        />
      </section>

      <section aria-labelledby="standings-heading" className="mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-glow">
              {selectedCategory?.label ?? "All categories"}
            </p>
            <h2 id="standings-heading" className="mt-1 font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">
              {view === "overall" ? "Championship standings" : `${VIEWS.find((item) => item.key === view)?.label ?? ""} standings`}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{getPeriodDescription(view, date, week, month)}</p>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Through {formatLondonDate(today, { day: "numeric", month: "short" })}
          </p>
        </div>

        <dl className="mt-4 grid grid-cols-3 border-y border-border py-3">
          <Stat label="Athletes" value={fmt(rows.length)} icon={Users} />
          <Stat label="Points" value={fmt(totalPoints)} icon={Medal} />
          <Stat label="Total days" value={fmt(athleteDays)} icon={CalendarDays} />
        </dl>

        {rows.length > 0 ? <RankingPodium rows={rows.filter((row) => row.rank <= 3)} /> : null}

        <div className="mt-4 overflow-hidden rounded-sm border border-border bg-card ">
          <div className="hidden grid-cols-[3.5rem_minmax(0,1fr)_7rem_12rem_7rem] gap-4 border-b border-border bg-background/40 px-5 py-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted-foreground md:grid">
            <span>Rank</span>
            <span>Athlete</span>
            <span className="text-right">Points</span>
            <span>Activity total</span>
            <span className="text-right">Days logged</span>
          </div>
          {rows.length > 0 ? (
            <ol aria-label={`${CATEGORY_LABELS[category]} ${view} rankings`}>
              {rows.map((row) => (
                <LeaderboardItem key={row.athlete.id} row={row} category={category} />
              ))}
            </ol>
          ) : (
            <div className="px-5 py-12 text-center">
              <Trophy className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-3 font-bold">No activity in this period</p>
              <p className="mt-1 text-sm text-muted-foreground">Choose another January date or category.</p>
            </div>
          )}
        </div>
      </section>

      <TieRules />
    </main>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: string; icon: LucideIcon }) {
  return (
    <div className="border-r border-border px-3 last:border-r-0 sm:px-4">
      <dt className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground sm:text-xs">
        <Icon className="size-3.5 shrink-0 text-primary-glow" aria-hidden />
        <span className="leading-tight">{label}</span>
      </dt>
      <dd className="mt-2 font-display text-3xl font-extrabold tabular-nums leading-none sm:text-4xl">{value}</dd>
    </div>
  );
}

function RankingPodium({ rows }: { rows: LeaderboardRow[] }) {
  return (
    <section aria-label="Leading positions" className="mt-5">
      <p className="sport-label mb-2 text-muted-foreground">The front runners</p>
      <ol className="grid grid-cols-3 gap-2 sm:gap-4">
        {rows.map((row) => (
          <li key={row.athlete.id} className={cn("min-w-0 border-t-2 border-primary-glow bg-card px-3 py-4 sm:p-5", row.rank === 1 && "podium-leader bg-gold/10")}>
            <p className={cn("broadcast-rank font-display text-4xl font-extrabold leading-none sm:text-5xl", row.rank === 1 ? "text-gold" : "text-muted-foreground")}>{row.sharedRank ? "=" : ""}{String(row.rank).padStart(2, "0")}</p>
            <Link to="/athletes/$athleteId" params={{ athleteId: row.athlete.id }} className="mt-4 block break-words font-display text-xl font-bold leading-tight underline-offset-4 hover:underline sm:text-3xl">{row.athlete.name}</Link>
            <p className="mt-1 break-words text-xs text-muted-foreground">{CLUB_NAME[row.athlete.club]}</p>
            <p className="mt-4 border-t border-border pt-3 font-display text-4xl font-extrabold tabular-nums leading-none sm:text-5xl">{fmt(row.points)}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Points</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PeriodControls({
  view,
  date,
  week,
  month,
  onChange,
}: {
  view: LeaderboardView;
  date: string;
  week: string;
  month: string;
  onChange: (changes: Partial<{ view: LeaderboardView; category: LeaderboardCategory; date: string; week: string; month: string }>) => void;
}) {
  if (view === "overall") {
    return (
      <div className="mt-4 flex items-start gap-2 rounded-sm border border-border bg-background/40 px-3 py-3 text-sm text-muted-foreground">
        <Trophy className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
        <p>Full challenge standings · 1–31 January 2027 · Europe/London</p>
      </div>
    );
  }

  const inputClass = "mt-1.5 h-11 w-full rounded-sm border border-input bg-background/70 px-3 text-sm font-semibold text-foreground outline-hidden focus:ring-2 focus:ring-ring sm:w-auto";
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-sm border border-border bg-background/40 p-3 sm:flex-row sm:items-end sm:justify-between">
      <label className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {view === "daily" ? "Day" : view === "weekly" ? "Week containing" : "Month"}
        {view === "daily" ? (
          <input
            type="date"
            value={date}
            min={MIN_DATE}
            max={MAX_DATE}
            onChange={(event) => {
              const nextDate = normaliseDate(event.target.value);
              onChange({ date: nextDate, week: getMonday(nextDate) });
            }}
            className={inputClass}
          />
        ) : view === "weekly" ? (
          <input
            type="date"
            value={week}
            min="2026-12-28"
            max={MAX_DATE}
            onChange={(event) => onChange({ week: getMonday(normaliseDate(event.target.value)) })}
            className={inputClass}
          />
        ) : (
          <input
            type="month"
            value={month}
            min={CHALLENGE_MONTH}
            max={CHALLENGE_MONTH}
            onChange={(event) => onChange({ month: normaliseMonth(event.target.value) })}
            className={inputClass}
          />
        )}
      </label>
      <p className="text-xs leading-relaxed text-muted-foreground sm:max-w-xs sm:text-right">
        {view === "weekly" ? "Monday–Sunday, Europe/London. Pick any day to select its week." : "All dates use Europe/London."}
      </p>
    </div>
  );
}

function getPeriodDescription(view: LeaderboardView, date: string, week: string, month: string): string {
  if (view === "daily") return formatLondonDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  if (view === "weekly") return `${formatWeekRange(week)} · Monday–Sunday`;
  if (view === "monthly") return formatLondonDate(`${month}-01`, { month: "long", year: "numeric" });
  return "Cumulative F1 points across all challenge days";
}

function LeaderboardItem({ row, category }: { row: LeaderboardRow; category: LeaderboardCategory }) {
  const first = row.rank === 1;
  return (
    <li
      data-testid="leaderboard-row"
      className={cn("border-b border-border px-4 py-4 last:border-b-0 sm:px-5", first && "bg-gold/10")}
    >
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[3.5rem_minmax(0,1fr)_7rem_12rem_7rem] md:gap-4">
        <div className="text-center">
          <span className={cn("font-display text-3xl font-extrabold italic leading-none", first ? "text-gold" : "text-muted-foreground")}>
            {row.sharedRank ? `=${row.rank}` : row.rank}
          </span>
          {row.sharedRank ? <span className="mt-1 block text-[0.6rem] font-bold uppercase tracking-wider text-gold">Tied</span> : null}
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-sm font-display text-lg font-bold", first ? "bg-gold-gradient text-gold-foreground" : "bg-accent text-accent-foreground")} aria-hidden>
            {initials(row.athlete.name)}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-bold">
              <Link
                to="/athletes/$athleteId"
                params={{ athleteId: row.athlete.id }}
                className="truncate underline-offset-4 hover:underline"
              >
                {row.athlete.name}
              </Link>
              {first ? <Crown className="size-4 shrink-0 text-gold" aria-label="Leader" /> : null}
            </p>
            <p className="truncate text-xs text-muted-foreground">{CLUB_NAME[row.athlete.club]}</p>
            <p className="mt-1 truncate text-[0.7rem] font-semibold text-primary-glow">
              {row.wins} {row.wins === 1 ? "win" : "wins"} · {row.podiums} {row.podiums === 1 ? "podium" : "podiums"}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p data-testid="leaderboard-points" className="font-display text-3xl font-extrabold tabular-nums leading-none">{fmt(row.points)}</p>
          <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-widest text-muted-foreground">points</p>
        </div>

        <div className="col-span-3 grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-t border-border pt-3 md:contents md:border-t-0 md:pt-0">
          <div className="min-w-0">
            <p className="mb-1 text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground md:hidden">Activity total</p>
            <ActivityTotals row={row} category={category} />
          </div>
          <div className="text-right md:text-right">
            <p className="mb-1 text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground md:hidden">Days logged</p>
            <p className="font-display text-2xl font-extrabold tabular-nums leading-none">{row.daysLogged}</p>
            <p className="mt-1 text-xs text-muted-foreground">{row.daysLogged === 1 ? "day" : "days"}</p>
          </div>
        </div>
      </div>
    </li>
  );
}

function ActivityTotals({ row, category }: { row: LeaderboardRow; category: LeaderboardCategory }) {
  if (category !== "all") {
    return (
      <p className="font-display text-2xl font-extrabold tabular-nums leading-none">
        {fmt(row.totals[category])} <span className="font-sans text-xs font-semibold text-muted-foreground">{CATEGORY_UNITS[category]}</span>
      </p>
    );
  }
  return (
    <dl className="grid grid-cols-3 gap-2">
      {(["steps", "cardio", "lifts"] as const).map((key) => (
        <div key={key} className="min-w-0">
          <dt className="truncate text-[0.6rem] font-bold uppercase tracking-wider text-muted-foreground">{key === "lifts" ? "Weights" : CATEGORY_LABELS[key]}</dt>
          <dd className="mt-0.5 truncate font-display text-lg font-bold tabular-nums" title={`${fmt(row.totals[key])} ${CATEGORY_UNITS[key]}`}>
            {compact(row.totals[key])} <span className="ml-1 font-sans text-[0.6rem] font-semibold text-muted-foreground">{CATEGORY_UNITS[key]}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TieRules() {
  return (
    <section aria-labelledby="tie-rules-heading" className="mt-6 grid gap-4 rounded-sm border border-border bg-card p-5  lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div>
        <div className="flex items-center gap-2">
          <Info className="size-5 shrink-0 text-primary-glow" aria-hidden />
          <h2 id="tie-rules-heading" className="font-display text-2xl font-extrabold uppercase">Points and ties</h2>
        </div>
        <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li><strong className="text-foreground">Double points:</strong> steps and cardio are worth double weightlifting reps, so a daily win earns {pointsFor("steps", 1)} points in steps or cardio and {pointsFor("lifts", 1)} in weightlifting.</li>
          <li><strong className="text-foreground">Daily scoring:</strong> equal performances share the higher F1 points; the next rank is skipped.</li>
          <li><strong className="text-foreground">Standings:</strong> points, then daily wins, daily podiums, activity total for single-category views, and days logged.</li>
          <li><strong className="text-foreground">Still level:</strong> athletes share the rank and the next rank is skipped.</li>
        </ol>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-primary-glow">All dates use Europe/London · Weeks run Monday–Sunday</p>
      </div>
      <div className="space-y-4 lg:max-w-xs">
        {([
          { key: "steps", label: "Steps and cardio" },
          { key: "lifts", label: "Weightlifting" },
        ] as const).map((scale) => (
          <div key={scale.key}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{scale.label}</h3>
            <ol className="mt-2 grid grid-cols-5 gap-1.5" aria-label={`${scale.label} points for the top ten`}>
              {POINTS_SCALE.map((_, index) => (
                <li key={index} className={cn("rounded-sm border px-2 py-1.5 text-center", index === 0 ? "border-gold/50 bg-gold/10 text-gold" : "border-border bg-background/40")}>
                  <span className="block text-[0.55rem] font-bold uppercase text-muted-foreground">P{index + 1}</span>
                  <span className="font-display text-xl font-extrabold leading-none">{pointsFor(scale.key, index + 1)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
