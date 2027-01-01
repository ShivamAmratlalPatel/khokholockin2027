import { pointsFor } from "./challenge";
import type { CategoryKey, Club } from "./placeholder-data";

export const LONDON_TIME_ZONE = "Europe/London";
export const CHALLENGE_MONTH = "2027-01";
export const MIN_DATE = "2027-01-01";
export const MAX_DATE = "2027-01-31";

export type LeaderboardView = "overall" | "daily" | "weekly" | "monthly";
export type LeaderboardCategory = "all" | CategoryKey;

export type Athlete = {
  id: string;
  name: string;
  club: Club;
};

export type ActivityEntry = {
  athleteId: string;
  /** London-local calendar date, YYYY-MM-DD. */
  date: string;
  category: CategoryKey;
  value: number;
};

export type DailyScore = ActivityEntry & {
  rank: number;
  points: number;
};

export type LeaderboardRow = {
  athlete: Athlete;
  rank: number;
  sharedRank: boolean;
  points: number;
  totals: Record<CategoryKey, number>;
  daysLogged: number;
  wins: number;
  podiums: number;
};

export type PeriodSelection = {
  date: string;
  week: string;
  month: string;
};

export const CATEGORY_LABELS: Record<LeaderboardCategory, string> = {
  all: "All categories",
  steps: "Steps",
  cardio: "Cardio",
  lifts: "Weightlifting",
};

export const CATEGORY_UNITS: Record<CategoryKey, string> = {
  steps: "steps",
  cardio: "min",
  lifts: "reps",
};

export function normaliseView(value: string | undefined): LeaderboardView {
  return value === "daily" || value === "weekly" || value === "monthly" ? value : "overall";
}

export function normaliseCategory(value: string | undefined): LeaderboardCategory {
  return value === "steps" || value === "cardio" || value === "lifts" ? value : "all";
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Clamp a calendar date to the January 2027 challenge window; anything else becomes the fallback day. */
export function normaliseDate(value: string | undefined, fallback = MIN_DATE): string {
  if (!value || !isDateKey(value)) return fallback;
  if (value < MIN_DATE) return MIN_DATE;
  if (value > MAX_DATE) return MAX_DATE;
  return value;
}

export function normaliseMonth(value: string | undefined): string {
  return value === CHALLENGE_MONTH ? value : CHALLENGE_MONTH;
}

/** Date keys are London-local calendar days; UTC arithmetic only moves the calendar key. */
export function addDays(dateKey: string, amount: number): string {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function getMonday(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00Z`);
  const day = date.getUTCDay();
  const offset = day === 0 ? -6 : 1 - day;
  return addDays(dateKey, offset);
}

export function normaliseWeek(value: string | undefined, fallback = MIN_DATE): string {
  return getMonday(normaliseDate(value, fallback));
}

export function getLondonDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: LONDON_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatLondonDate(
  dateKey: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: LONDON_TIME_ZONE,
  }).format(new Date(`${dateKey}T12:00:00Z`));
}

export function formatWeekRange(week: string): string {
  const end = addDays(week, 6);
  const startOptions: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const endOptions: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
  if (week.slice(0, 4) !== end.slice(0, 4)) startOptions.year = "numeric";
  return `${formatLondonDate(week, startOptions)} – ${formatLondonDate(end, endOptions)}`;
}

export function isDateInPeriod(date: string, view: LeaderboardView, selection: PeriodSelection): boolean {
  if (view === "overall") return date >= MIN_DATE && date <= MAX_DATE;
  if (view === "daily") return date === selection.date;
  if (view === "weekly") return date >= selection.week && date <= addDays(selection.week, 6);
  return date.slice(0, 7) === selection.month;
}

/**
 * Score each category and day independently. Equal performances share the higher
 * points and use competition ranking: 1, 2, 2, 4 rather than 1, 2, 2, 3.
 */
export function getDailyScores(entries: ActivityEntry[]): DailyScore[] {
  const groups = new Map<string, ActivityEntry[]>();
  for (const entry of entries) {
    if (entry.value <= 0) continue;
    const key = `${entry.date}|${entry.category}`;
    const group = groups.get(key);
    if (group) group.push(entry);
    else groups.set(key, [entry]);
  }

  const scores: DailyScore[] = [];
  for (const group of groups.values()) {
    group.sort((a, b) => b.value - a.value || a.athleteId.localeCompare(b.athleteId));
    let previous: ActivityEntry | undefined;
    let previousRank = 0;
    group.forEach((entry, index) => {
      const rank = previous && previous.value === entry.value ? previousRank : index + 1;
      scores.push({ ...entry, rank, points: pointsFor(entry.category, rank) });
      previous = entry;
      previousRank = rank;
    });
  }
  return scores;
}

function compareRows(a: LeaderboardRow, b: LeaderboardRow, category: LeaderboardCategory): number {
  if (a.points !== b.points) return b.points - a.points;
  if (a.wins !== b.wins) return b.wins - a.wins;
  if (a.podiums !== b.podiums) return b.podiums - a.podiums;
  if (category !== "all" && a.totals[category] !== b.totals[category]) {
    return b.totals[category] - a.totals[category];
  }
  if (a.daysLogged !== b.daysLogged) return b.daysLogged - a.daysLogged;
  return a.athlete.name.localeCompare(b.athlete.name);
}

function sameStanding(a: LeaderboardRow, b: LeaderboardRow, category: LeaderboardCategory): boolean {
  return (
    a.points === b.points &&
    a.wins === b.wins &&
    a.podiums === b.podiums &&
    a.daysLogged === b.daysLogged &&
    (category === "all" || a.totals[category] === b.totals[category])
  );
}

export type BuildLeaderboardOptions = {
  athletes: Athlete[];
  entries: ActivityEntry[];
  view: LeaderboardView;
  category: LeaderboardCategory;
  date: string;
  week: string;
  month: string;
};

export function buildLeaderboard({
  athletes,
  entries,
  view,
  category,
  date,
  week,
  month,
}: BuildLeaderboardOptions): LeaderboardRow[] {
  const selection = { date, week, month };
  const periodEntries = entries.filter(
    (entry) =>
      isDateInPeriod(entry.date, view, selection) &&
      (category === "all" || entry.category === category),
  );
  const periodScores = getDailyScores(entries).filter(
    (score) =>
      isDateInPeriod(score.date, view, selection) &&
      (category === "all" || score.category === category),
  );

  const rows = athletes
    .map((athlete): LeaderboardRow => {
      const ownEntries = periodEntries.filter((entry) => entry.athleteId === athlete.id);
      const ownScores = periodScores.filter((score) => score.athleteId === athlete.id);
      const totals: Record<CategoryKey, number> = { steps: 0, cardio: 0, lifts: 0 };
      for (const entry of ownEntries) totals[entry.category] += entry.value;
      return {
        athlete,
        rank: 0,
        sharedRank: false,
        points: ownScores.reduce((sum, score) => sum + score.points, 0),
        totals,
        daysLogged: new Set(ownEntries.filter((entry) => entry.value > 0).map((entry) => entry.date)).size,
        wins: ownScores.filter((score) => score.rank === 1 && score.points > 0).length,
        podiums: ownScores.filter((score) => score.rank <= 3 && score.points > 0).length,
      };
    })
    .filter((row) => row.daysLogged > 0 || row.points > 0);

  rows.sort((a, b) => compareRows(a, b, category));
  let previous: LeaderboardRow | undefined;
  let previousRank = 0;
  rows.forEach((row, index) => {
    row.rank = previous && sameStanding(previous, row, category) ? previousRank : index + 1;
    previous = row;
    previousRank = row.rank;
  });
  const rankCounts = new Map<number, number>();
  for (const row of rows) rankCounts.set(row.rank, (rankCounts.get(row.rank) ?? 0) + 1);
  for (const row of rows) row.sharedRank = (rankCounts.get(row.rank) ?? 0) > 1;
  return rows;
}
