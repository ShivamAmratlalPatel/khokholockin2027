import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Award, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Flame, Pencil, Trophy, type LucideIcon } from "lucide-react";
import { z } from "zod";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CATEGORY_META } from "@/components/category-meta";
import { ActivityCalendar } from "@/components/profile/activity-calendar";
import { ActivityHistory } from "@/components/profile/activity-history";
import { BadgeGrid } from "@/components/profile/badge-grid";
import { EntryEditor } from "@/components/profile/entry-editor";
import { DailyChart, ProgressChart, type ChartMetric } from "@/components/profile/profile-charts";
import { useActivities } from "@/lib/activity-store";
import { CHALLENGE_DAYS } from "@/lib/challenge";
import { CLUB_NAME, dayLabel, fmt, initials } from "@/lib/format";
import { DEFAULT_DATE, type LeaderboardCategory } from "@/lib/leaderboards";
import { rosterQuery } from "@/lib/roster";
import { CATEGORY_KEYS, buildProfile, type Position } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  chart: z.string().optional(),
});

export const Route = createFileRoute("/athletes/$athleteId")({
  validateSearch: searchSchema,
  loader: async ({ params, context }) => {
    const athletes = await context.queryClient.ensureQueryData(rosterQuery);
    const athlete = athletes.find((item) => item.id === params.athleteId);
    if (!athlete) throw notFound();
    return { athlete };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Athlete — KHO KHO LOCK IN 2027" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.athlete.name} — KHO KHO LOCK IN 2027`;
    const description = `${loaderData.athlete.name}'s challenge profile: totals, daily performance, monthly progress, activity calendar, leaderboard position and badges.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ProfilePage,
  notFoundComponent: AthleteNotFound,
  errorComponent: ProfileError,
});

function AthleteNotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="font-display text-4xl font-extrabold uppercase">Athlete not found</h1>
      <p className="mt-3 text-sm text-muted-foreground">That profile doesn't exist. Pick an athlete from the full list.</p>
      <Link to="/athletes" className="mt-6 inline-flex h-11 items-center rounded-sm bg-primary-gradient px-6 text-sm font-bold text-primary-foreground">
        All athletes
      </Link>
    </main>
  );
}

function ProfileError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="font-display text-4xl font-extrabold uppercase">This profile didn't load</h1>
      <button
        type="button"
        onClick={() => {
          router.invalidate();
          reset();
        }}
        className="mt-6 inline-flex h-11 items-center rounded-sm bg-primary-gradient px-6 text-sm font-bold text-primary-foreground"
      >
        Try again
      </button>
    </main>
  );
}

const METRICS: ReadonlyArray<{ key: ChartMetric; label: string }> = [
  { key: "steps", label: "Steps" },
  { key: "cardio", label: "Cardio" },
  { key: "lifts", label: "Weights" },
  { key: "points", label: "Points" },
];

const POSITIONS: ReadonlyArray<{ key: LeaderboardCategory; label: string }> = [
  { key: "all", label: "Overall" },
  { key: "steps", label: "Steps" },
  { key: "cardio", label: "Cardio" },
  { key: "lifts", label: "Weightlifting" },
];

const rankText = (position: Position | null) => (position ? `${position.shared ? "=" : ""}P${position.rank}` : "–");

function ProfilePage() {
  const { athlete } = Route.useLoaderData();
  const search = Route.useSearch();
  const { data: athletes } = useSuspenseQuery(rosterQuery);
  const entries = useActivities();
  const profile = useMemo(
    () => buildProfile({ athleteId: athlete.id, athletes, entries, through: DEFAULT_DATE }),
    [athlete.id, athletes, entries],
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!profile) return <AthleteNotFound />;

  const metric: ChartMetric = METRICS.find((item) => item.key === search.chart)?.key ?? "steps";
  const overall = profile.positions.all;
  const editingDay = profile.days.find((day) => day.date === editing) ?? null;
  const today = profile.days.find((day) => day.date === profile.through);
  const earned = profile.badges.filter((badge) => badge.earned).length;
  const leader = overall?.rank === 1;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8 lg:px-6">
      <Link to="/athletes" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden />
        All athletes
      </Link>

      <header className="athlete-masthead relative mt-3 overflow-hidden rounded-sm border border-border bg-hero p-5  sm:p-8">
        <div className="pitch-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="flex min-w-0 items-center gap-4">
            <span
              className={cn(
                "medal-patch flex size-20 shrink-0 items-center justify-center rounded-sm font-display text-3xl font-extrabold sm:size-24 sm:text-4xl",
                leader ? "bg-gold-gradient text-gold-foreground " : "bg-primary-gradient text-primary-foreground ",
              )}
              aria-hidden
            >
              {initials(athlete.name)}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-glow">
                {CLUB_NAME[athlete.club]} Kho Kho Club
              </p>
              <h1 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none sm:text-6xl">{athlete.name}</h1>
              <span className="mt-2 inline-block rounded-sm border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-gold">
                Manchester roster
              </span>
            </div>
          </div>
          <div className="flex items-end justify-between gap-6 sm:justify-end">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">Overall position</p>
              <p data-testid="overall-position" className="font-display text-6xl font-extrabold italic leading-none text-gold-gradient sm:text-7xl">
                {rankText(overall)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{overall ? `of ${overall.of} athletes` : "Nothing logged yet"}</p>
            </div>
            <div className="text-right">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">Points</p>
              <p data-testid="profile-points" className="font-display text-6xl font-extrabold tabular-nums leading-none sm:text-7xl">{fmt(profile.points)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {overall?.ahead
                  ? overall.ahead.gap > 0
                    ? `${fmt(overall.ahead.gap)} behind ${overall.ahead.name}`
                    : `Level with ${overall.ahead.name}`
                  : leader
                    ? "Leading the challenge"
                    : "\u00a0"}
              </p>
            </div>
          </div>
        </div>
        {today ? (
          <button
            type="button"
            onClick={() => setEditing(today.date)}
            className="relative mt-5 inline-flex h-11 items-center gap-2 rounded-sm bg-gold-gradient px-5 text-sm font-bold text-gold-foreground "
          >
            <Pencil className="size-4" aria-hidden />
            {today.logged ? "Edit today's entry" : "Add today's entry"}
          </button>
        ) : null}
      </header>

      <Section id="totals" eyebrow={`Through ${dayLabel(profile.through)}`} title="Cumulative totals">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-border py-5 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_KEYS.map((key) => {
            const meta = CATEGORY_META[key];
            return <Tile key={key} label={meta.label} value={fmt(profile.totals[key])} detail={meta.unit} icon={meta.icon} tone={meta.text} />;
          })}
          <Tile label="Days logged" value={String(profile.daysLogged)} detail={`of ${profile.daysElapsed} so far`} icon={CalendarDays} tone="text-primary-glow" />
          <Tile label="Streak" value={String(profile.currentStreak)} detail={`best ${profile.bestStreak} days`} icon={Flame} tone="text-gold" />
          <Tile label="Daily wins" value={String(profile.wins)} detail={`${profile.podiums} podiums`} icon={Trophy} tone="text-gold" />
        </dl>
      </Section>

      <Section id="position" eyebrow="Championship" title="Leaderboard position">
        <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {POSITIONS.map((item) => {
            const position = profile.positions[item.key];
            return (
              <li key={item.key}>
                <Link
                  to="/leaderboards"
                  search={{ view: "overall", category: item.key }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-l-2 border-primary-glow bg-card p-4 transition-colors hover:border-primary-glow/60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">{item.label}</span>
                    <span className={cn("mt-1 block font-display text-4xl font-extrabold italic leading-none", position?.rank === 1 ? "text-gold" : "text-foreground")}>
                      {rankText(position)}
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {position ? `${fmt(position.points)} pts · of ${position.of}` : "Not ranked yet"}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section id="daily" eyebrow="Day by day" title="Daily performance">
          <div className="border-l border-border pl-3  sm:p-5">
            <nav aria-label="Daily chart" className="grid grid-cols-4 gap-1 rounded-sm bg-background/70 p-1">
              {METRICS.map((item) => (
                <Link
                  key={item.key}
                  to="/athletes/$athleteId"
                  params={{ athleteId: athlete.id }}
                  search={{ chart: item.key }}
                  replace
                  resetScroll={false}
                  aria-current={metric === item.key ? "true" : undefined}
                  className={cn(
                    "rounded-sm px-1 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground",
                    metric === item.key && "bg-primary-gradient text-primary-foreground ",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <figure className="mt-4" aria-label={`Daily ${metric} for each day of January`}>
              <DailyChart days={profile.days} metric={metric} />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                {metric === "points" ? "Points earned each day across all three categories." : "Gold bars are days this athlete won the category."}
              </figcaption>
            </figure>
          </div>
        </Section>

        <Section id="progress" eyebrow="January so far" title="Monthly progress">
          <div className="border-l border-border pl-3  sm:p-5">
            <div className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span>Day {profile.daysElapsed} of {CHALLENGE_DAYS}</span>
              <span>{Math.round((profile.daysElapsed / CHALLENGE_DAYS) * 100)}% complete</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-sm bg-muted" aria-hidden>
              <div className="h-full rounded-sm bg-gold-gradient" style={{ width: `${(profile.daysElapsed / CHALLENGE_DAYS) * 100}%` }} />
            </div>
            <figure className="mt-4" aria-label="Running points total across January">
              <ProgressChart days={profile.days} />
              <figcaption className="mt-2 text-xs text-muted-foreground">Running points total across the month.</figcaption>
            </figure>
          </div>
        </Section>
      </div>

      <Section id="weeks" eyebrow="Monday – Sunday" title="Week by week">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
          {profile.weeks.map((week, index) => (
            <li key={week.week} className={cn("border-l border-border pl-3 sm:p-4", !week.started && "opacity-50")}>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">Week {index + 1}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{week.label}</p>
              <p className="mt-2 font-display text-3xl font-extrabold tabular-nums leading-none">
                {week.started ? fmt(week.points) : "–"}
                <span className="ml-1 font-sans text-xs font-semibold text-muted-foreground">pts</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {week.started ? `${week.daysLogged} of ${week.daysElapsed} days logged` : "Not started"}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Section id="calendar" eyebrow="Tap a day to edit" title="January calendar">
          <div className="border-l border-border pl-3  sm:p-5">
            <ActivityCalendar days={profile.days} today={profile.through} onSelect={(day) => setEditing(day.date)} />
          </div>
        </Section>

        <Section id="history" eyebrow="Newest first" title="Activity history">
          <ActivityHistory days={profile.days} onEdit={(day) => setEditing(day.date)} />
        </Section>
      </div>

      <Section id="badges" eyebrow={`${earned} of ${profile.badges.length} earned`} title="Achievement badges" icon={Award}>
        <BadgeGrid badges={profile.badges} />
      </Section>

      <EntryEditor athlete={athlete} day={editingDay} onClose={() => setEditing(null)} onSaved={setNotice} />

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
        {notice ? (
          <p className="inline-flex items-center gap-2 rounded-sm border border-success/40 bg-card px-4 py-2.5 text-sm font-bold text-foreground ">
            <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
            {notice}
          </p>
        ) : null}
      </div>
    </main>
  );
}

function Section({
  id,
  eyebrow,
  title,
  icon: Icon,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="mt-8">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-glow">{eyebrow}</p>
      <h2 id={`${id}-heading`} className="mb-4 mt-1 flex items-center gap-2 font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">
        {Icon ? <Icon className="size-7 shrink-0 text-gold" aria-hidden /> : null}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Tile({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: LucideIcon; tone: string }) {
  return (
    <div className="min-w-0 border-l border-border pl-3 sm:p-4">
      <dt className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        <Icon className={cn("size-3.5 shrink-0", tone)} aria-hidden />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-2 truncate font-display text-3xl font-extrabold tabular-nums leading-none sm:text-4xl">{value}</dd>
      <dd className="mt-1 truncate text-xs text-muted-foreground">{detail}</dd>
    </div>
  );
}
