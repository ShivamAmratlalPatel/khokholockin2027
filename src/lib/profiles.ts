import { CHALLENGE_DAYS, ENTRY_LIMITS } from "./challenge";
import { fmt, shortDate } from "./format";
import {
  CHALLENGE_MONTH,
  DEFAULT_DATE,
  MAX_DATE,
  MIN_DATE,
  addDays,
  buildLeaderboard,
  getDailyScores,
  getMonday,
  isDateKey,
  type ActivityEntry,
  type Athlete,
  type LeaderboardCategory,
} from "./leaderboards";
import type { CategoryKey } from "./placeholder-data";

export const CATEGORY_KEYS = ["steps", "cardio", "lifts"] as const satisfies readonly CategoryKey[];

export type DayValues = Record<CategoryKey, number>;

export const dayKey = (day: number) => `${CHALLENGE_MONTH}-${String(day).padStart(2, "0")}`;
export const isChallengeDate = (date: string) => isDateKey(date) && date >= MIN_DATE && date <= MAX_DATE;

export type ParsedValue = { ok: true; value: number } | { ok: false; error: string };

/** Blank means "nothing logged". Only whole numbers from 0 up to the daily limit are accepted. */
export function parseEntryValue(category: CategoryKey, raw: string): ParsedValue {
  const text = raw.trim().replace(/,/g, "");
  if (text === "") return { ok: true, value: 0 };
  if (!/^\d+$/.test(text)) return { ok: false, error: "Enter a whole number, 0 or more." };
  const value = Number(text);
  const limit = ENTRY_LIMITS[category];
  if (value > limit) return { ok: false, error: `The most you can log for one day is ${fmt(limit)}.` };
  return { ok: true, value };
}

/** Replace one athlete's entry for one January 2027 day. A zero removes that category. */
export function applyDayEntry(
  entries: ActivityEntry[],
  athleteId: string,
  date: string,
  values: DayValues,
): ActivityEntry[] {
  if (!isChallengeDate(date)) throw new Error("Entries must be for a day in January 2027.");
  for (const category of CATEGORY_KEYS) {
    const value = values[category];
    if (!Number.isInteger(value) || value < 0 || value > ENTRY_LIMITS[category]) {
      throw new Error(`Invalid ${category} value.`);
    }
  }
  const kept = entries.filter((entry) => !(entry.athleteId === athleteId && entry.date === date));
  for (const category of CATEGORY_KEYS) {
    if (values[category] > 0) kept.push({ athleteId, date, category, value: values[category] });
  }
  return kept;
}

export type ProfileDay = {
  date: string;
  day: number;
  values: DayValues;
  points: DayValues;
  ranks: Record<CategoryKey, number | null>;
  dayPoints: number;
  cumulativePoints: number;
  logged: boolean;
  /** After the latest day with results; nothing can be logged yet. */
  future: boolean;
};

export type Position = {
  rank: number;
  shared: boolean;
  of: number;
  points: number;
  ahead: { name: string; gap: number } | null;
};

type Stats = {
  daysLogged: number;
  bestStreak: number;
  wins: number;
  podiums: number;
  tripleDays: number;
  bestSteps: number;
  points: number;
  totals: DayValues;
};

function summarise(days: ProfileDay[]): Stats {
  const stats: Stats = {
    daysLogged: 0,
    bestStreak: 0,
    wins: 0,
    podiums: 0,
    tripleDays: 0,
    bestSteps: 0,
    points: 0,
    totals: { steps: 0, cardio: 0, lifts: 0 },
  };
  let run = 0;
  for (const day of days) {
    run = day.logged ? run + 1 : 0;
    stats.bestStreak = Math.max(stats.bestStreak, run);
    if (day.logged) stats.daysLogged += 1;
    stats.points += day.dayPoints;
    stats.bestSteps = Math.max(stats.bestSteps, day.values.steps);
    let scoring = 0;
    for (const category of CATEGORY_KEYS) {
      stats.totals[category] += day.values[category];
      const rank = day.ranks[category];
      if (day.points[category] > 0) scoring += 1;
      if (rank === 1 && day.points[category] > 0) stats.wins += 1;
      if (rank !== null && rank <= 3 && day.points[category] > 0) stats.podiums += 1;
    }
    if (scoring === CATEGORY_KEYS.length) stats.tripleDays += 1;
  }
  return stats;
}

export type BadgeIcon =
  | "flag" | "flame" | "calendar" | "crown" | "medal" | "zap"
  | "footprints" | "heart" | "dumbbell" | "star" | "rocket";

type BadgeRule = {
  id: string;
  name: string;
  description: string;
  kind: "achievement" | "milestone";
  icon: BadgeIcon;
  target: number;
  value: (stats: Stats) => number;
};

/** Every badge is awarded automatically from logged activity; nobody hands them out. */
export const BADGE_RULES: readonly BadgeRule[] = [
  { id: "first-log", name: "Off the Mark", description: "Log your first day", kind: "achievement", icon: "flag", target: 1, value: (s) => s.daysLogged },
  { id: "streak-3", name: "Hat-trick", description: "Log 3 days in a row", kind: "achievement", icon: "flame", target: 3, value: (s) => s.bestStreak },
  { id: "streak-7", name: "Week Locked", description: "Log 7 days in a row", kind: "achievement", icon: "flame", target: 7, value: (s) => s.bestStreak },
  { id: "streak-14", name: "Fortnight Force", description: "Log 14 days in a row", kind: "achievement", icon: "flame", target: 14, value: (s) => s.bestStreak },
  { id: "full-month", name: "Full Lock In", description: "Log all 31 days", kind: "achievement", icon: "calendar", target: CHALLENGE_DAYS, value: (s) => s.daysLogged },
  { id: "day-win", name: "Top Step", description: "Win a category for a day", kind: "achievement", icon: "crown", target: 1, value: (s) => s.wins },
  { id: "wins-5", name: "Serial Winner", description: "Win 5 daily categories", kind: "achievement", icon: "crown", target: 5, value: (s) => s.wins },
  { id: "podiums-10", name: "Podium Regular", description: "Finish top three 10 times", kind: "achievement", icon: "medal", target: 10, value: (s) => s.podiums },
  { id: "triple", name: "Triple Threat", description: "Score in all three categories on one day", kind: "achievement", icon: "zap", target: 1, value: (s) => s.tripleDays },
  { id: "steps-20k-day", name: "20K Day", description: "20,000 steps in a single day", kind: "achievement", icon: "rocket", target: 20_000, value: (s) => s.bestSteps },
  { id: "steps-100k", name: "100K Club", description: "100,000 steps in total", kind: "milestone", icon: "footprints", target: 100_000, value: (s) => s.totals.steps },
  { id: "steps-300k", name: "Road Warrior", description: "300,000 steps in total", kind: "milestone", icon: "footprints", target: 300_000, value: (s) => s.totals.steps },
  { id: "cardio-500", name: "Engine Room", description: "500 cardio minutes in total", kind: "milestone", icon: "heart", target: 500, value: (s) => s.totals.cardio },
  { id: "cardio-1500", name: "Iron Lungs", description: "1,500 cardio minutes in total", kind: "milestone", icon: "heart", target: 1_500, value: (s) => s.totals.cardio },
  { id: "lifts-2500", name: "Rep Machine", description: "2,500 reps in total", kind: "milestone", icon: "dumbbell", target: 2_500, value: (s) => s.totals.lifts },
  { id: "lifts-7500", name: "Heavy Metal", description: "7,500 reps in total", kind: "milestone", icon: "dumbbell", target: 7_500, value: (s) => s.totals.lifts },
  { id: "points-100", name: "Century", description: "Reach 100 points", kind: "milestone", icon: "star", target: 100, value: (s) => s.points },
  { id: "points-250", name: "Quarter Thousand", description: "Reach 250 points", kind: "milestone", icon: "star", target: 250, value: (s) => s.points },
];

export type Badge = Omit<BadgeRule, "value"> & {
  current: number;
  earned: boolean;
  /** London date the badge was first reached, or null while locked. */
  earnedOn: string | null;
};

export type WeekSummary = {
  week: string;
  label: string;
  points: number;
  daysLogged: number;
  daysElapsed: number;
  started: boolean;
};

export type Profile = {
  athlete: Athlete;
  through: string;
  days: ProfileDay[];
  totals: DayValues;
  points: number;
  daysLogged: number;
  daysElapsed: number;
  wins: number;
  podiums: number;
  currentStreak: number;
  bestStreak: number;
  positions: Record<LeaderboardCategory, Position | null>;
  badges: Badge[];
  weeks: WeekSummary[];
};

export type BuildProfileOptions = {
  athleteId: string;
  athletes: Athlete[];
  entries: ActivityEntry[];
  /** Latest London day with results. */
  through?: string;
};

export function buildProfile({
  athleteId,
  athletes,
  entries,
  through = DEFAULT_DATE,
}: BuildProfileOptions): Profile | null {
  const athlete = athletes.find((item) => item.id === athleteId);
  if (!athlete) return null;

  const scores = new Map<string, { value: number; rank: number; points: number }>();
  for (const score of getDailyScores(entries)) {
    if (score.athleteId === athleteId) scores.set(`${score.date}|${score.category}`, score);
  }

  let cumulative = 0;
  const days: ProfileDay[] = [];
  for (let day = 1; day <= CHALLENGE_DAYS; day += 1) {
    const date = dayKey(day);
    const values: DayValues = { steps: 0, cardio: 0, lifts: 0 };
    const points: DayValues = { steps: 0, cardio: 0, lifts: 0 };
    const ranks: Record<CategoryKey, number | null> = { steps: null, cardio: null, lifts: null };
    for (const category of CATEGORY_KEYS) {
      const score = scores.get(`${date}|${category}`);
      if (!score) continue;
      values[category] = score.value;
      points[category] = score.points;
      ranks[category] = score.rank;
    }
    const dayPoints = points.steps + points.cardio + points.lifts;
    cumulative += dayPoints;
    days.push({
      date,
      day,
      values,
      points,
      ranks,
      dayPoints,
      cumulativePoints: cumulative,
      logged: values.steps + values.cardio + values.lifts > 0,
      future: date > through,
    });
  }

  const elapsed = days.filter((day) => !day.future);
  const stats = summarise(days);

  // Today may simply not be logged yet, so a streak that ran up to yesterday still counts.
  let index = elapsed.length - 1;
  if (index >= 0 && !elapsed[index]?.logged) index -= 1;
  let currentStreak = 0;
  while (index >= 0 && elapsed[index]?.logged) {
    currentStreak += 1;
    index -= 1;
  }

  const prefixes = days.map((_, position) => summarise(days.slice(0, position + 1)));
  const badges = BADGE_RULES.map(({ value, ...rule }): Badge => {
    const current = value(stats);
    const firstDay = prefixes.findIndex((prefix) => value(prefix) >= rule.target);
    const earned = current >= rule.target;
    return { ...rule, current, earned, earnedOn: earned ? (days[firstDay]?.date ?? null) : null };
  });

  const positions: Record<LeaderboardCategory, Position | null> = { all: null, steps: null, cardio: null, lifts: null };
  for (const category of ["all", ...CATEGORY_KEYS] as const) {
    const rows = buildLeaderboard({
      athletes,
      entries,
      view: "overall",
      category,
      date: through,
      week: getMonday(through),
      month: CHALLENGE_MONTH,
    });
    const place = rows.findIndex((row) => row.athlete.id === athleteId);
    const row = rows[place];
    if (!row) continue;
    const above = place > 0 ? rows[place - 1] : undefined;
    positions[category] = {
      rank: row.rank,
      shared: row.sharedRank,
      of: rows.length,
      points: row.points,
      ahead: above ? { name: above.athlete.name, gap: above.points - row.points } : null,
    };
  }

  const weekMap = new Map<string, WeekSummary>();
  for (const day of days) {
    const week = getMonday(day.date);
    const summary = weekMap.get(week) ?? {
      week,
      label: `${shortDate(week < MIN_DATE ? MIN_DATE : week)} – ${shortDate(addDays(week, 6) > MAX_DATE ? MAX_DATE : addDays(week, 6))}`,
      points: 0,
      daysLogged: 0,
      daysElapsed: 0,
      started: false,
    };
    if (!day.future) {
      summary.started = true;
      summary.daysElapsed += 1;
      summary.points += day.dayPoints;
      if (day.logged) summary.daysLogged += 1;
    }
    weekMap.set(week, summary);
  }

  return {
    athlete,
    through,
    days,
    totals: stats.totals,
    points: stats.points,
    daysLogged: stats.daysLogged,
    daysElapsed: elapsed.length,
    wins: stats.wins,
    podiums: stats.podiums,
    currentStreak,
    bestStreak: stats.bestStreak,
    positions,
    badges,
    weeks: [...weekMap.values()],
  };
}
