import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Crown,
  Dumbbell,
  Footprints,
  HeartPulse,
  Medal,
  Minus,
  PlusCircle,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Announcements, announcementsQuery } from "@/components/announcements";
import { ClubLogos } from "@/components/club-logos";
import { Countdown } from "@/components/countdown";
import { POINTS_SCALE } from "@/lib/challenge";
import {
  ATHLETE_COUNT,
  CATEGORY_LEADERS,
  DAILY_ACTIVITY,
  SAMPLE_DATE_LABEL,
  SAMPLE_DAY,
  TOP_FIVE,
  type CategoryKey,
  type Club,
} from "@/lib/placeholder-data";
import { cn } from "@/lib/utils";

const TITLE = "KHO KHO LOCK IN 2027 — January fitness challenge";
const DESCRIPTION =
  "Live standings for the Manchester and Leicestershire Kho Kho Clubs challenge: daily steps, cardio and weightlifting, scored 25-18-15-12-10-8-6-4-2-1.";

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
  loader: ({ context }) => context.queryClient.ensureQueryData(announcementsQuery),
  component: Index,
  errorComponent: HomeError,
  notFoundComponent: () => <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">This page doesn't exist.</p>,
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
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-5 lg:space-y-10 lg:px-6 lg:py-8">
      <Hero />
      <Announcements />
      <QuickActions />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-6">
        <div className="space-y-8 lg:col-span-8 lg:space-y-10">
          <DailyActivitySection />
          <TopFive />
        </div>
        <div className="space-y-8 lg:col-span-4 lg:space-y-6">
          <CategoryLeaders />
          <PointsCard />
        </div>
      </div>
    </main>
  );
}

function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-glow">{eyebrow}</p>
        <h2 className="font-display text-3xl font-extrabold uppercase italic leading-none sm:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-hero shadow-glow">
      <div className="pitch-lines absolute inset-0" aria-hidden />
      <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end lg:gap-10 lg:p-10">
        <div>
          <div className="flex items-center gap-3">
            <ClubLogos size="md" />
            <p className="text-xs font-bold uppercase leading-snug tracking-[0.2em] text-muted-foreground">
              Manchester <span className="text-gold">×</span> Leicestershire
              <span className="block">Kho Kho Clubs</span>
            </p>
          </div>
          <h1 className="mt-5 font-display text-[4.25rem] font-extrabold uppercase italic leading-[0.85] sm:text-8xl lg:text-9xl">
            Lock In<span className="text-gold-gradient">.</span>
            <span className="block text-gold-gradient">2027</span>
          </h1>
          <p className="mt-4 max-w-md text-base text-muted-foreground sm:text-lg">
            31 days. Three disciplines. One leaderboard. Log your steps, cardio and lifts every day and race
            for the podium.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/log"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold-gradient px-6 font-bold text-gold-foreground shadow-gold transition-transform hover:-translate-y-0.5"
            >
              <PlusCircle className="size-5" aria-hidden />
              Log today's activity
            </Link>
            <Link
              to="/leaderboards"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-background/40 px-6 font-bold backdrop-blur-sm transition-colors hover:bg-accent"
            >
              View leaderboards
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          <Countdown />
          <dl className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: "Athletes", value: String(ATHLETE_COUNT) },
              { label: "Days", value: "31" },
              { label: "Categories", value: "3" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border bg-background/40 px-3 py-3 backdrop-blur-sm">
                <dd className="font-display text-3xl font-extrabold leading-none">{stat.value}</dd>
                <dt className="mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

function QuickActions() {
  const base =
    "group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary-glow/60 hover:bg-surface";
  const icon = "flex size-11 shrink-0 items-center justify-center rounded-xl";
  const body = (title: string, text: string) => (
    <span className="min-w-0">
      <span className="block truncate font-display text-xl font-bold uppercase leading-tight">{title}</span>
      <span className="block truncate text-xs text-muted-foreground">{text}</span>
    </span>
  );
  return (
    <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Link to="/log" className={base}>
        <span className={cn(icon, "bg-gold/15 text-gold")}>
          <PlusCircle className="size-5" aria-hidden />
        </span>
        {body("Log activity", "Any day in January")}
      </Link>
      <Link to="/leaderboards" className={base}>
        <span className={cn(icon, "bg-primary/25 text-primary-glow")}>
          <Trophy className="size-5" aria-hidden />
        </span>
        {body("Leaderboards", "Daily · weekly · monthly")}
      </Link>
      <Link to="/athletes" className={base}>
        <span className={cn(icon, "bg-steps/15 text-steps")}>
          <Users className="size-5" aria-hidden />
        </span>
        {body("Athletes", "Profiles and badges")}
      </Link>
      <Link to="/" hash="points" className={base}>
        <span className={cn(icon, "bg-cardio/15 text-cardio")}>
          <Medal className="size-5" aria-hidden />
        </span>
        {body("How points work", "F1-style scoring")}
      </Link>
    </section>
  );
}

function SampleTag() {
  return (
    <span className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
      Sample data
    </span>
  );
}

function DailyActivitySection() {
  return (
    <section aria-label="Today's activity">
      <SectionHeading
        eyebrow={`Day ${SAMPLE_DAY} · ${SAMPLE_DATE_LABEL}`}
        title="Today's activity"
        action={<SampleTag />}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {DAILY_ACTIVITY.map((item) => {
          const style = CATEGORY[item.key];
          const Icon = style.icon;
          const peak = Math.max(...item.trend);
          const up = item.change >= 0;
          return (
            <article key={item.key} className={cn("rounded-2xl border bg-card p-4 shadow-card", style.ring)}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", style.tint, style.text)}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="truncate text-sm font-bold uppercase tracking-wider">{item.label}</span>
                </span>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold",
                    up ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive",
                  )}
                >
                  {up ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />}
                  {Math.abs(item.change)}%
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3 sm:flex-col sm:items-stretch">
                <p className="min-w-0">
                  <span className="block font-display text-5xl font-extrabold tabular-nums leading-none sm:text-4xl">
                    {fmt(item.total)}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{item.unit} across both clubs</span>
                </p>
                <div className="flex h-12 shrink-0 items-end gap-1 sm:h-10 sm:gap-1.5" aria-hidden>
                  {item.trend.map((value, i) => (
                    <span
                      key={i}
                      className={cn("w-1.5 rounded-full sm:w-auto sm:flex-1 sm:rounded-sm", style.bar, i === item.trend.length - 1 ? "opacity-100" : "opacity-35")}
                      style={{ height: `${Math.round((value / peak) * 100)}%` }}
                    />
                  ))}
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Average</dt>
                  <dd className="font-bold tabular-nums">
                    {fmt(item.average)} {item.unit}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Logged</dt>
                  <dd className="font-bold tabular-nums">
                    {item.logged} of {ATHLETE_COUNT}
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
        "flex size-10 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold",
        gold ? "bg-gold-gradient text-gold-foreground" : "bg-accent text-accent-foreground",
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

function Move({ move }: { move: number }) {
  if (move === 0) {
    return (
      <span className="inline-flex items-center text-muted-foreground" title="No change">
        <Minus className="size-3.5" aria-hidden />
        <span className="sr-only">No change</span>
      </span>
    );
  }
  const up = move > 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-bold", up ? "text-success" : "text-destructive")}>
      {up ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />}
      {Math.abs(move)}
      <span className="sr-only">{up ? "places up" : "places down"}</span>
    </span>
  );
}

function TopFive() {
  const leaderPoints = TOP_FIVE[0]?.points ?? 1;
  return (
    <section aria-label="Overall top five">
      <SectionHeading
        eyebrow="Overall points"
        title="Top five"
        action={
          <Link
            to="/leaderboards"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary-glow hover:text-foreground"
          >
            Full table
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <ol className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        {TOP_FIVE.map((row) => {
          const first = row.rank === 1;
          return (
            <li
              key={row.name}
              data-testid="top-five-row"
              className={cn(
                "relative grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-3 last:border-b-0 sm:px-5",
                first && "bg-gold/10",
              )}
            >
              <span
                className={cn(
                  "w-7 text-center font-display text-3xl font-extrabold italic leading-none",
                  first ? "text-gold" : "text-muted-foreground",
                )}
              >
                {row.rank}
              </span>
              <Avatar name={row.name} gold={first} />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate font-bold">
                  <span className="truncate">{row.name}</span>
                  {first ? <Crown className="size-4 shrink-0 text-gold" aria-label="Leader" /> : null}
                </p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="truncate">{CLUB_NAME[row.club]}</span>
                  <span aria-hidden>·</span>
                  <span className="shrink-0 text-primary-glow">+{row.todayPoints} today</span>
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div
                    className={cn("h-full rounded-full", first ? "bg-gold-gradient" : "bg-primary-gradient")}
                    style={{ width: `${Math.round((row.points / leaderPoints) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                <p className="font-display text-3xl font-extrabold tabular-nums leading-none">{row.points}</p>
                <p className="mt-1 flex items-center justify-end gap-1.5 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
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

function CategoryLeaders() {
  return (
    <section aria-label="Category leaders">
      <SectionHeading eyebrow="Today's best" title="Category leaders" />
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {CATEGORY_LEADERS.map((leader) => {
          const style = CATEGORY[leader.key];
          const Icon = style.icon;
          return (
            <article key={leader.key} data-testid="category-leader" className="rounded-2xl border border-border bg-card p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className={cn("inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em]", style.text)}>
                  <Icon className="size-4" aria-hidden />
                  {leader.label}
                </span>
                <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-bold text-gold">+{POINTS_SCALE[0]} pts</span>
              </div>
              <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <Avatar name={leader.name} gold />
                <div className="min-w-0">
                  <p className="truncate font-bold">{leader.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{CLUB_NAME[leader.club]}</p>
                </div>
              </div>
              <p className="mt-3 font-display text-4xl font-extrabold tabular-nums leading-none">
                {fmt(leader.value)} <span className="text-lg font-bold uppercase text-muted-foreground">{leader.unit}</span>
              </p>
              <p className="mt-2 truncate text-xs text-muted-foreground">
                {fmt(leader.margin)} {leader.unit} clear of {leader.runnerUp}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PointsCard() {
  return (
    <section id="points" aria-label="How points work" className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-card">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-glow">Scoring</p>
      <h2 className="font-display text-3xl font-extrabold uppercase italic leading-none">How points work</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        Every day, the top ten in each category score points. Ties share the higher points.
      </p>
      <ol className="mt-4 grid grid-cols-5 gap-2">
        {POINTS_SCALE.map((points, i) => (
          <li
            key={i}
            className={cn(
              "rounded-lg border px-1 py-2 text-center",
              i === 0 ? "border-gold/50 bg-gold/10" : "border-border bg-background/40",
            )}
          >
            <span className="block text-[0.6rem] font-semibold uppercase tracking-wider text-muted-foreground">P{i + 1}</span>
            <span className={cn("block font-display text-2xl font-extrabold leading-none", i === 0 && "text-gold")}>{points}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
