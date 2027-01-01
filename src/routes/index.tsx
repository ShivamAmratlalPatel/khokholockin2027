import { useMemo } from "react";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Dumbbell,
  Footprints,
  HeartPulse,
  Minus,
  type LucideIcon,
} from "lucide-react";
import { ActivityRules } from "@/components/activity-rules";
import { Announcements, announcementsQuery } from "@/components/announcements";
import { ClubLogos } from "@/components/club-logos";
import { Countdown } from "@/components/countdown";
import { POINTS_SCALE, pointsFor } from "@/lib/challenge";
import { resultsQuery } from "@/lib/activity-store";
import { buildDashboard, type Dashboard } from "@/lib/dashboard";
import { dayLabel } from "@/lib/format";
import type { CategoryKey, Club } from "@/lib/placeholder-data";
import { rosterQuery } from "@/lib/roster";
import { cn } from "@/lib/utils";

const TITLE = "KHO KHO LOCK IN 2027 — January fitness challenge";
const DESCRIPTION =
  "Live standings for the Manchester and Leicestershire Kho Kho Clubs challenge: daily steps, cardio and weightlifting, scored F1 style, with steps and cardio worth double.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(announcementsQuery),
      context.queryClient.ensureQueryData(rosterQuery),
      context.queryClient.ensureQueryData(resultsQuery),
    ]);
  },
  component: Index,
  errorComponent: HomeError,
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">This page doesn't exist.</p>
  ),
});

function HomeError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 text-sm">
      <p className="text-destructive">The home page didn't load.</p>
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

const CATEGORY: Record<CategoryKey, { icon: LucideIcon; text: string; tint: string; bar: string; ring: string }> = {
  steps: { icon: Footprints, text: "text-steps", tint: "bg-steps/15", bar: "bg-steps", ring: "border-steps/30" },
  cardio: { icon: HeartPulse, text: "text-cardio", tint: "bg-cardio/15", bar: "bg-cardio", ring: "border-cardio/30" },
  lifts: { icon: Dumbbell, text: "text-lifts", tint: "bg-lifts/15", bar: "bg-lifts", ring: "border-lifts/30" },
};

const CLUB_NAME: Record<Club, string> = { MCR: "Manchester", LEI: "Leicestershire" };

const fmt = (n: number) => n.toLocaleString("en-GB");
const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2);

function Index() {
  const { data: athletes } = useSuspenseQuery(rosterQuery);
  const { data: results } = useSuspenseQuery(resultsQuery);
  const dashboard = useMemo(() => buildDashboard(athletes, results.entries, results.today), [athletes, results]);
  return (
    <main className="mx-auto max-w-6xl px-4 py-5 lg:px-6 lg:py-8">
      <Hero />
      <div className="mt-6">
        <Announcements />
      </div>
      <QuickActions />
      <div className="mt-8">
        <DailyActivitySection dashboard={dashboard} today={results.today} athleteCount={athletes.length} />
      </div>
      <div className="mt-10">
        <ActivityRules />
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <TopFive rows={dashboard.topFive} />
        <CategoryLeaders leaders={dashboard.leaders} />
      </div>
      <div className="mt-10">
        <PointsCard />
      </div>
    </main>
  );
}

function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-b border-border pb-3">
      <div className="min-w-0">
        <p className="sport-label text-primary-glow">{eyebrow}</p>
        <h2 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function Hero() {
  const { data: athletes } = useSuspenseQuery(rosterQuery);
  return (
    <section className="championship-hero overflow-hidden" aria-label="The January championship">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex items-center gap-4">
            <ClubLogos size="lg" />
            <p className="sport-label leading-relaxed text-muted-foreground">
              Manchester <span className="text-gold">×</span> Leicestershire
              <span className="block">Kho Kho Clubs present</span>
            </p>
          </div>
          <h1 className="competition-title mt-5 font-display text-[clamp(3.7rem,8vw,7.4rem)] font-extrabold uppercase leading-[0.87] sm:mt-7">
            KHO KHO
            <span className="mt-2 block">
              LOCK IN <span className="text-gold">2027</span>
            </span>
          </h1>
          <p className="mt-4 font-display text-lg font-bold uppercase tracking-wide sm:mt-6 sm:text-2xl">
            31 days. Three disciplines. <span className="text-gold">One champion.</span>
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Log your steps, cardio and lifts every day. Earn your points. Race for the podium.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:gap-3">
            <Link
              to="/log"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-gold px-2 text-xs font-bold uppercase tracking-wider text-gold-foreground transition-colors hover:bg-gold/90 sm:px-5 sm:text-sm"
            >
              Log today's activity <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to="/leaderboards"
              className="inline-flex min-h-12 items-center justify-center gap-2 border border-border px-2 text-xs font-bold uppercase tracking-wider transition-colors hover:bg-accent sm:px-5 sm:text-sm"
            >
              View leaderboards <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <aside className="flex flex-col justify-between border-t border-border bg-background/30 p-5 sm:p-8 md:grid md:grid-cols-2 md:items-center md:gap-8 lg:flex lg:items-stretch lg:gap-0 lg:border-t-0 lg:border-l lg:p-6">
          <div className="hidden md:block">
            <p className="sport-label text-gold">January championship</p>
            <p className="mt-3 whitespace-nowrap font-display text-5xl font-extrabold leading-none">
              01—31<span className="mt-2 block text-3xl text-muted-foreground">JANUARY 2027</span>
            </p>
            <div className="mt-5 border-l-2 border-primary-glow pl-4 text-sm uppercase tracking-wider text-muted-foreground">
              Two clubs.
              <br />
              One collective commitment.
            </div>
          </div>
          <div className="min-w-0 lg:mt-8">
            <Countdown />
          </div>
        </aside>
      </div>
      <dl className="grid grid-cols-3 border-t border-border bg-primary/25">
        {[
          { label: "Athletes", value: String(athletes.length), detail: "The starting field" },
          { label: "Days", value: "31", detail: "Every day counts" },
          { label: "Disciplines", value: "03", detail: "Steps · cardio · lifts" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="min-w-0 border-r border-border px-4 py-4 last:border-r-0 sm:grid sm:grid-cols-[4rem_minmax(0,1fr)] sm:items-center sm:gap-4 sm:px-6 sm:py-5 lg:px-8"
          >
            <dd className="font-display text-5xl font-extrabold tabular-nums leading-none sm:text-6xl">{stat.value}</dd>
            <dt className="mt-2 sm:mt-0">
              <span className="sport-label block">{stat.label}</span>
              <span className="mt-1 hidden text-xs text-muted-foreground sm:block">{stat.detail}</span>
            </dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

function QuickActions() {
  return (
    <section aria-label="Quick actions" className="mt-5 grid grid-cols-2 border-y border-border lg:grid-cols-4">
      {[
        { to: "/log" as const, title: "Log activity", detail: "Today or yesterday" },
        { to: "/leaderboards" as const, title: "Leaderboards", detail: "Daily · weekly · monthly" },
        { to: "/athletes" as const, title: "Athletes", detail: "Profiles and achievements" },
        { to: "/" as const, title: "How points work", detail: "F1-style scoring", hash: "points" },
      ].map((item) => (
        <Link
          key={item.title}
          to={item.to}
          {...(item.hash ? { hash: item.hash } : {})}
          className="group grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-r border-border px-3 py-3 transition-colors last:border-r-0 hover:bg-card sm:px-5"
        >
          <span className="min-w-0">
            <span className="block font-display text-xl font-bold uppercase">{item.title}</span>
            <span className="block text-xs text-muted-foreground">{item.detail}</span>
          </span>
          <ArrowRight className="size-4 text-gold" aria-hidden />
        </Link>
      ))}
    </section>
  );
}

function LoggedTag({ logged, of }: { logged: number; of: number }) {
  return (
    <span className="shrink-0 border-l-2 border-gold pl-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">
      {logged > 0 ? `${logged} of ${of} logged` : "No submissions yet"}
    </span>
  );
}

function DailyActivitySection({
  dashboard,
  today,
  athleteCount,
}: {
  dashboard: Dashboard;
  today: string;
  athleteCount: number;
}) {
  return (
    <section aria-label="Today's activity">
      <SectionHeading
        eyebrow={`Day ${Number(today.slice(-2))} · ${dayLabel(today)}`}
        title="Today's activity"
        action={<LoggedTag logged={dashboard.loggedToday} of={athleteCount} />}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {dashboard.activity.map((item, index) => {
          const style = CATEGORY[item.key];
          const peak = Math.max(1, ...item.trend);
          return (
            <article key={item.key} className={cn("discipline-panel bg-card px-4 py-5 sm:px-5", style.text)}>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl font-bold uppercase">
                  {item.label}
                </h3>
                <span className="font-display text-lg text-muted-foreground">0{index + 1}</span>
              </div>
              <p className="mt-4">
                <span className="block font-display text-[clamp(2.6rem,4vw,3.7rem)] font-extrabold tabular-nums leading-none text-foreground">
                  {fmt(item.total)}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{item.unit} across both clubs</span>
              </p>
              <div className="mt-5 flex h-12 items-end gap-1.5" aria-hidden>
                {item.trend.map((value, i) => (
                  <span
                    key={i}
                    className={cn("flex-1", style.bar, i === item.trend.length - 1 ? "opacity-100" : "opacity-30")}
                    style={{ height: `${Math.round((value / peak) * 100)}%` }}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                {item.change === null ? (
                  "No results the previous day"
                ) : (
                  <>
                    {item.change >= 0 ? (
                      <ArrowUp className="size-3" aria-hidden />
                    ) : (
                      <ArrowDown className="size-3" aria-hidden />
                    )}
                    <span className={item.change >= 0 ? "text-success" : "text-destructive"}>{Math.abs(item.change)}%</span> vs
                    previous day
                  </>
                )}
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs text-foreground">
                <div>
                  <dt className="text-muted-foreground">Average</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {fmt(item.average)} {item.unit}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Logged</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {item.logged} of {athleteCount}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Avatar({ name, gold = false }: { name: string; gold?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center font-display text-lg font-bold",
        gold ? "bg-gold text-gold-foreground" : "bg-accent text-accent-foreground",
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

function Move({ move }: { move: number }) {
  if (move === 0)
    return (
      <span className="inline-flex items-center text-muted-foreground" title="No change">
        <Minus className="size-3.5" aria-hidden />
        <span className="sr-only">No change</span>
      </span>
    );
  const up = move > 0;
  return (
    <span
      className={cn("inline-flex items-center gap-0.5 text-xs font-semibold", up ? "text-success" : "text-destructive")}
    >
      {up ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />}
      {Math.abs(move)}
      <span className="sr-only">{up ? "places up" : "places down"}</span>
    </span>
  );
}

function TopFive({ rows }: { rows: Dashboard["topFive"] }) {
  return (
    <section aria-label="Overall top five">
      <SectionHeading
        eyebrow="The points race"
        title="Overall top five"
        action={
          <Link
            to="/leaderboards"
            className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gold hover:text-foreground"
          >
            Full table <ChevronRight className="size-4" aria-hidden />
          </Link>
        }
      />
      {rows.length === 0 ? <p className="border-y border-border py-6 text-sm text-muted-foreground">No points recorded yet.</p> : null}
      <ol className="grid grid-cols-3 gap-x-2 gap-y-0 sm:gap-x-3">
        {rows.map((row) => {
          const podium = row.rank <= 3;
          return (
            <li
              key={row.id}
              data-testid="top-five-row"
              className={cn(
                podium
                  ? "min-w-0 border-t-2 border-primary-glow bg-card px-3 py-4 sm:px-4"
                  : "col-span-3 grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-4",
                row.rank === 1 && "podium-leader bg-gold/10",
              )}
            >
              <span
                className={cn(
                  "broadcast-rank font-display text-4xl font-extrabold leading-none",
                  row.rank === 1 ? "text-gold" : "text-muted-foreground",
                )}
              >
                {String(row.rank).padStart(2, "0")}
              </span>
              <div className={cn("min-w-0", podium && "mt-5")}>
                <p className={cn("font-display font-bold leading-tight", podium ? "text-xl sm:text-2xl" : "text-xl")}>
                  {row.name}
                </p>
                <p className="mt-1 break-words text-xs text-muted-foreground">{CLUB_NAME[row.club]}</p>
                <p className="mt-2 text-xs text-primary-glow">+{row.todayPoints} today</p>
              </div>
              <div className={cn(podium ? "mt-5 border-t border-border pt-3" : "text-right")}>
                <p
                  className={cn(
                    "font-display font-extrabold tabular-nums leading-none",
                    podium ? "text-5xl" : "text-3xl",
                  )}
                >
                  {row.points}
                </p>
                <p className="mt-2 flex items-center gap-2 text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                  pts <Move move={row.move} />
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function CategoryLeaders({ leaders }: { leaders: Dashboard["leaders"] }) {
  return (
    <section aria-label="Category leaders">
      <SectionHeading eyebrow="Setting the pace today" title="Discipline leaders" />
      {leaders.length === 0 ? <p className="border-y border-border py-6 text-sm text-muted-foreground">No results logged today yet.</p> : null}
      <div className="divide-y divide-border">
        {leaders.map((leader) => {
          const style = CATEGORY[leader.key];
          return (
            <article
              key={leader.key}
              data-testid="category-leader"
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-4 first:pt-1"
            >
              <div className="min-w-0">
                <p className={cn("sport-label", style.text)}>{leader.label}</p>
                <p className="mt-2 font-display text-2xl font-bold">{leader.name}</p>
                <p className="text-xs text-muted-foreground">{CLUB_NAME[leader.club]}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {leader.runnerUp === null
                    ? "First to log today"
                    : leader.runnerUp.margin > 0
                      ? `${fmt(leader.runnerUp.margin)} ${leader.unit} clear of ${leader.runnerUp.name}`
                      : `Level with ${leader.runnerUp.name}`}
                </p>
              </div>
              <div className="self-center text-right">
                <p className="font-display text-4xl font-extrabold tabular-nums leading-none">{fmt(leader.value)}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{leader.unit}</p>
                <p className="mt-2 text-xs font-semibold text-gold">+{pointsFor(leader.key, 1)} pts</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PointsCard() {
  return (
    <section
      id="points"
      aria-label="How points work"
      className="grid scroll-mt-24 gap-6 border-y border-border bg-card px-5 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center"
    >
      <div>
        <p className="sport-label text-primary-glow">The scoring system</p>
        <h2 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none">How points work</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Every day, the top ten in each category score points. Steps and cardio are worth double weightlifting reps. Ties share the
          higher points.
        </p>
      </div>
      <div className="space-y-5">
        {([
          { key: "steps", label: "Steps and cardio · double points" },
          { key: "lifts", label: "Weightlifting" },
        ] as const).map((scale) => (
          <div key={scale.key}>
            <h3 className="sport-label text-muted-foreground">{scale.label}</h3>
            <ol aria-label={scale.label} className="mt-3 grid grid-cols-5 gap-y-4 sm:grid-cols-10">
              {POINTS_SCALE.map((_, i) => (
                <li key={i} className="border-r border-border px-1 text-center last:border-r-0">
                  <span className="block text-[0.65rem] uppercase tracking-wider text-muted-foreground">P{i + 1}</span>
                  <span className={cn("mt-1 block font-display text-3xl font-extrabold leading-none", i < 3 && "text-gold")}>
                    {pointsFor(scale.key, i + 1)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
