import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
import { z } from "zod";
import { resultsQuery } from "@/lib/activity-store";
import { CLUB_NAME, fmt, initials } from "@/lib/format";
import { CHALLENGE_MONTH, buildLeaderboard, getMonday } from "@/lib/leaderboards";
import type { Club } from "@/lib/placeholder-data";
import { rosterQuery } from "@/lib/roster";
import { cn } from "@/lib/utils";

const TITLE = "Athletes — KHO KHO LOCK IN 2027";
const DESCRIPTION =
  "Every athlete in the challenge from Manchester and Leicestershire Kho Kho Clubs. Open a profile for totals, charts, calendar and badges.";

const searchSchema = z.object({
  q: z.string().optional(),
  club: z.string().optional(),
});

export const Route = createFileRoute("/athletes/")({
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
  component: AthletesPage,
  errorComponent: AthletesError,
  notFoundComponent: AthletesNotFound,
});

function AthletesError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 text-sm">
      <p className="text-destructive">The athlete list didn't load.</p>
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

function AthletesNotFound() {
  return <main className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">This athlete list doesn't exist.</main>;
}

const CLUBS: ReadonlyArray<{ key: Club | "all"; label: string }> = [
  { key: "all", label: "Both clubs" },
  { key: "MCR", label: "Manchester" },
  { key: "LEI", label: "Leicestershire" },
];

function AthletesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: roster } = useSuspenseQuery(rosterQuery);
  const { data: results } = useSuspenseQuery(resultsQuery);
  const query = (search.q ?? "").trim().toLowerCase();
  const club = search.club === "MCR" || search.club === "LEI" ? search.club : "all";

  const rows = buildLeaderboard({
    athletes: roster,
    entries: results.entries,
    view: "overall",
    category: "all",
    date: results.today,
    week: getMonday(results.today),
    month: CHALLENGE_MONTH,
  });
  const ranked = new Map(rows.map((row) => [row.athlete.id, row]));
  const athletes = roster.map((athlete) => ({ athlete, row: ranked.get(athlete.id) }))
    .sort((a, b) => (a.row?.rank ?? 999) - (b.row?.rank ?? 999) || a.athlete.name.localeCompare(b.athlete.name))
    .filter(({ athlete }) => (club === "all" || athlete.club === club) && athlete.name.toLowerCase().includes(query));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8 lg:px-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary-glow">The field</p>
          <h1 className="mt-1 font-display text-5xl font-extrabold uppercase leading-none sm:text-7xl">
            Athletes<span className="text-gold">.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            {roster.length} Manchester athletes. Open a profile for totals, charts, calendar and badges.
          </p>
        </div>
        <span className="mt-1 shrink-0 rounded-sm border border-gold/30 bg-gold/10 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-gold">
          Manchester roster
        </span>
      </header>

      <section aria-label="Find an athlete" className="mt-6 rounded-sm border border-border bg-card p-3  sm:p-4">
        <label className="relative block">
          <span className="sr-only">Search athletes by name</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={search.q ?? ""}
            placeholder="Search by name"
            onChange={(event) => {
              const value = event.target.value;
              navigate({
                to: ".",
                replace: true,
                search: (previous) => (value ? { ...previous, q: value } : club === "all" ? {} : { club }),
              });
            }}
            className="h-11 w-full rounded-sm border border-input bg-background/70 pl-9 pr-3 text-sm font-semibold text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
          />
        </label>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Club filter">
          {CLUBS.map((item) => (
            <Link
              key={item.key}
              to="/athletes"
              search={search.q ? { q: search.q, club: item.key } : { club: item.key }}
              aria-pressed={club === item.key}
              className={cn(
                "inline-flex h-10 shrink-0 items-center rounded-sm border px-3.5 text-sm font-semibold transition-colors",
                club === item.key
                  ? "border-transparent bg-primary-gradient text-primary-foreground"
                  : "border-border bg-background/40 text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      {athletes.length > 0 ? (
        <ul className="mt-6 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {athletes.map(({ athlete, row }) => (
            <li key={athlete.id}>
              <Link
                to="/athletes/$athleteId"
                params={{ athleteId: athlete.id }}
                data-testid="athlete-card"
                className="roster-entry grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card p-4  transition-colors hover:border-primary-glow/60"
              >
                <span
                  className={cn(
                    "flex size-14 shrink-0 items-center justify-center rounded-sm font-display text-xl font-bold",
                    row?.rank === 1 ? "bg-gold-gradient text-gold-foreground" : "bg-accent text-accent-foreground",
                  )}
                  aria-hidden
                >
                  {initials(athlete.name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-2xl font-bold">{athlete.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{CLUB_NAME[athlete.club]}</span>
                  <span className="mt-1 block truncate text-[0.7rem] font-semibold text-primary-glow">
                    {row ? `P${row.rank} · ${fmt(row.points)} pts · ${row.daysLogged} ${row.daysLogged === 1 ? "day" : "days"}` : "Nothing logged yet"}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-sm border border-border bg-card px-5 py-12 text-center text-sm text-muted-foreground">
          No athletes match that search.
        </p>
      )}
    </main>
  );
}
