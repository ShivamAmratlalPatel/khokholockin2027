import {
  CHALLENGE_MONTH,
  addDays,
  buildLeaderboard,
  getDailyScores,
  getMonday,
  type ActivityEntry,
  type Athlete,
} from "./leaderboards";
import type { CategoryKey, Club } from "./placeholder-data";

const CATEGORIES: ReadonlyArray<{ key: CategoryKey; label: string; unit: string }> = [
  { key: "steps", label: "Steps", unit: "steps" },
  { key: "cardio", label: "Cardio", unit: "min" },
  { key: "lifts", label: "Weightlifting", unit: "reps" },
];

export type Standing = {
  id: string;
  rank: number;
  name: string;
  club: Club;
  points: number;
  /** Places gained (+) or lost (-) since yesterday. */
  move: number;
  todayPoints: number;
};

export type DailyActivity = {
  key: CategoryKey;
  label: string;
  unit: string;
  total: number;
  average: number;
  logged: number;
  /** Change against yesterday's total, in percent; null when yesterday has no results. */
  change: number | null;
  /** Totals for the last seven days, oldest first. */
  trend: number[];
};

export type CategoryLeader = {
  key: CategoryKey;
  label: string;
  unit: string;
  name: string;
  club: Club;
  value: number;
  runnerUp: { name: string; margin: number } | null;
};

export type Dashboard = {
  /** People with any result today. */
  loggedToday: number;
  activity: DailyActivity[];
  topFive: Standing[];
  leaders: CategoryLeader[];
};

/** Home page figures, worked out from saved results up to and including today. */
export function buildDashboard(athletes: Athlete[], entries: ActivityEntry[], today: string): Dashboard {
  const people = new Map(athletes.map((athlete) => [athlete.id, athlete]));
  const eligible = entries.filter((entry) => entry.value > 0 && entry.date <= today && people.has(entry.athleteId));
  const yesterday = addDays(today, -1);
  const standings = (until: string) =>
    buildLeaderboard({
      athletes,
      entries: eligible.filter((entry) => entry.date <= until),
      view: "overall",
      category: "all",
      date: until,
      week: getMonday(until),
      month: CHALLENGE_MONTH,
    });
  const total = (key: CategoryKey, date: string) =>
    eligible.reduce((sum, entry) => (entry.category === key && entry.date === date ? sum + entry.value : sum), 0);

  const scores = getDailyScores(eligible).filter((score) => score.date === today);
  const before = new Map(standings(yesterday).map((row) => [row.athlete.id, row.rank]));

  const leaders: CategoryLeader[] = [];
  for (const category of CATEGORIES) {
    const [first, second] = scores.filter((score) => score.category === category.key);
    const winner = first && people.get(first.athleteId);
    if (!first || !winner) continue;
    const next = second && people.get(second.athleteId);
    leaders.push({
      ...category,
      name: winner.name,
      club: winner.club,
      value: first.value,
      runnerUp: second && next ? { name: next.name, margin: first.value - second.value } : null,
    });
  }

  return {
    loggedToday: new Set(scores.map((score) => score.athleteId)).size,
    activity: CATEGORIES.map((category) => {
      const sum = total(category.key, today);
      const previous = total(category.key, yesterday);
      const logged = scores.filter((score) => score.category === category.key).length;
      return {
        ...category,
        total: sum,
        average: logged > 0 ? Math.round(sum / logged) : 0,
        logged,
        change: previous > 0 ? Math.round(((sum - previous) / previous) * 100) : null,
        trend: Array.from({ length: 7 }, (_, index) => total(category.key, addDays(today, index - 6))),
      };
    }),
    topFive: standings(today)
      .slice(0, 5)
      .map((row) => ({
        id: row.athlete.id,
        rank: row.rank,
        name: row.athlete.name,
        club: row.athlete.club,
        points: row.points,
        move: (before.get(row.athlete.id) ?? row.rank) - row.rank,
        todayPoints: scores.reduce((sum, score) => (score.athleteId === row.athlete.id ? sum + score.points : sum), 0),
      })),
    leaders,
  };
}
