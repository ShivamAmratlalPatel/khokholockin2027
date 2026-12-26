import { z } from "zod";
import {
  addDays,
  buildLeaderboard,
  formatLondonDate,
  getMonday,
  isDateKey,
  MAX_DATE,
  MIN_DATE,
  normaliseDate,
  type ActivityEntry,
  type Athlete,
} from "./leaderboards";
import type { CategoryKey } from "./placeholder-data";
import type { StoryLeader, StoryLeaderboardRow, StoryResult } from "./story";

export const WEEKLY_POST_LEADERBOARD_SIZE = 3;

export type WeeklyPostData = {
  date: string;
  start: string;
  end: string;
  rangeLabel: string;
  summary: { submissions: number; steps: number; cardio: number; lifts: number };
  leaders: Record<CategoryKey, StoryLeader | null>;
  leaderboard: StoryLeaderboardRow[];
};

export const weeklyQuerySchema = z.object({
  date: z
    .string()
    .refine(
      (value) => isDateKey(value) && value >= MIN_DATE && value <= MAX_DATE,
      "Pick a day in January 2027.",
    ),
});

export function getWeeklyQueryEnd(selectedDate: string): string {
  const sunday = addDays(getMonday(normaliseDate(selectedDate)), 6);
  return sunday > MAX_DATE ? MAX_DATE : sunday;
}

export function weeklyRangeLabel(start: string, end: string): string {
  const from = formatLondonDate(start, { day: "numeric", month: "short" });
  const to = formatLondonDate(end, { day: "numeric", month: "short", year: "numeric" });
  return `${from} – ${to}`;
}

/** Weekly totals use challenge days in the selected Monday–Sunday week; standings stop at its end. */
export function buildWeeklyPostData(
  selectedDate: string,
  athletes: Athlete[],
  results: StoryResult[],
): WeeklyPostData {
  const date = normaliseDate(selectedDate);
  const monday = getMonday(date);
  const start = monday < MIN_DATE ? MIN_DATE : monday;
  const sunday = addDays(monday, 6);
  const end = sunday > MAX_DATE ? MAX_DATE : sunday;
  const included = new Set(athletes.map((athlete) => athlete.id));
  const eligible = results.filter(
    (result) => included.has(result.athleteId) && result.date >= MIN_DATE && result.date <= end,
  );
  const weekly = eligible.filter((result) => result.date >= start && result.date <= end);
  const summary = weekly.reduce(
    (total, result) => ({
      submissions: total.submissions + 1,
      steps: total.steps + result.steps,
      cardio: total.cardio + result.cardio,
      lifts: total.lifts + result.lifts,
    }),
    { submissions: 0, steps: 0, cardio: 0, lifts: 0 },
  );

  const names = new Map(athletes.map((athlete) => [athlete.id, athlete.name]));
  const leaders: WeeklyPostData["leaders"] = { steps: null, cardio: null, lifts: null };
  for (const category of ["steps", "cardio", "lifts"] as const) {
    const totals = new Map<string, number>();
    for (const result of weekly) {
      totals.set(result.athleteId, (totals.get(result.athleteId) ?? 0) + result[category]);
    }
    const best = Math.max(0, ...totals.values());
    if (best > 0) {
      leaders[category] = {
        names: [...totals.entries()]
          .filter(([, value]) => value === best)
          .map(([id]) => names.get(id) ?? "Unknown")
          .sort(),
        value: best,
      };
    }
  }

  const entries: ActivityEntry[] = [];
  for (const result of eligible) {
    const base = { athleteId: result.athleteId, date: result.date };
    if (result.steps > 0) entries.push({ ...base, category: "steps", value: result.steps });
    if (result.cardio > 0) entries.push({ ...base, category: "cardio", value: result.cardio });
    if (result.lifts > 0) entries.push({ ...base, category: "lifts", value: result.lifts });
  }
  const leaderboard = buildLeaderboard({
    athletes,
    entries,
    view: "overall",
    category: "all",
    date: end,
    week: end,
    month: end.slice(0, 7),
  })
    .slice(0, WEEKLY_POST_LEADERBOARD_SIZE)
    .map((row) => ({
      id: row.athlete.id,
      rank: row.rank,
      name: row.athlete.name,
      club: row.athlete.club,
      points: row.points,
      daysLogged: row.daysLogged,
    }));

  return {
    date,
    start,
    end,
    rangeLabel: weeklyRangeLabel(start, end),
    summary,
    leaders,
    leaderboard,
  };
}
