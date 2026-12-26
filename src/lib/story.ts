import { z } from "zod";
import {
  buildLeaderboard,
  getDailyScores,
  isDateKey,
  MAX_DATE,
  MIN_DATE,
  type ActivityEntry,
  type Athlete,
} from "./leaderboards";
import type { CategoryKey, Club } from "./placeholder-data";

export const STORY_LEADERBOARD_SIZE = 8;

export type StoryResult = {
  athleteId: string;
  date: string;
  steps: number;
  cardio: number;
  lifts: number;
};

export type StoryLeader = { names: string[]; value: number };
export type StoryLeaderboardRow = {
  id: string;
  rank: number;
  name: string;
  club: Club;
  points: number;
  daysLogged: number;
};

export type StoryData = {
  date: string;
  summary: { submissions: number; steps: number; cardio: number; lifts: number };
  leaders: Record<CategoryKey, StoryLeader | null>;
  leaderboard: StoryLeaderboardRow[];
};

export const storyQuerySchema = z.object({
  date: z
    .string()
    .refine(
      (value) => isDateKey(value) && value >= MIN_DATE && value <= MAX_DATE,
      "Pick a day in January 2027.",
    ),
});

/** Daily figures are for the chosen day; standings include every result up to its London midnight. */
export function buildStoryData(
  date: string,
  athletes: Athlete[],
  results: StoryResult[],
): StoryData {
  const included = new Set(athletes.map((athlete) => athlete.id));
  const eligible = results.filter(
    (result) => included.has(result.athleteId) && result.date <= date,
  );
  const daily = eligible.filter((result) => result.date === date);
  const summary = daily.reduce(
    (total, result) => ({
      submissions: total.submissions + 1,
      steps: total.steps + result.steps,
      cardio: total.cardio + result.cardio,
      lifts: total.lifts + result.lifts,
    }),
    { submissions: 0, steps: 0, cardio: 0, lifts: 0 },
  );

  const entries: ActivityEntry[] = [];
  for (const result of eligible) {
    const base = { athleteId: result.athleteId, date: result.date };
    if (result.steps > 0) entries.push({ ...base, category: "steps", value: result.steps });
    if (result.cardio > 0) entries.push({ ...base, category: "cardio", value: result.cardio });
    if (result.lifts > 0) entries.push({ ...base, category: "lifts", value: result.lifts });
  }

  const leaders: StoryData["leaders"] = { steps: null, cardio: null, lifts: null };
  const names = new Map(athletes.map((athlete) => [athlete.id, athlete.name]));
  const winners = getDailyScores(entries).filter(
    (score) => score.date === date && score.rank === 1 && score.points > 0,
  );
  for (const winner of winners) {
    const current = leaders[winner.category];
    const name = names.get(winner.athleteId) ?? "Unknown";
    leaders[winner.category] = current
      ? { names: [...current.names, name].sort(), value: current.value }
      : { names: [name], value: winner.value };
  }

  const leaderboard = buildLeaderboard({
    athletes,
    entries,
    view: "overall",
    category: "all",
    date,
    week: date,
    month: date.slice(0, 7),
  })
    .slice(0, STORY_LEADERBOARD_SIZE)
    .map((row) => ({
      id: row.athlete.id,
      rank: row.rank,
      name: row.athlete.name,
      club: row.athlete.club,
      points: row.points,
      daysLogged: row.daysLogged,
    }));

  return { date, summary, leaders, leaderboard };
}
