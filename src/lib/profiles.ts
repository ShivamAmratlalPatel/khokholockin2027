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
  type DailyScore,
  type LeaderboardCategory,
  type LeaderboardRow,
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
  bestCardio: number;
  bestLifts: number;
  /** Days with all three categories logged. */
  fullDays: number;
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
    bestCardio: 0,
    bestLifts: 0,
    fullDays: 0,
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
    stats.bestCardio = Math.max(stats.bestCardio, day.values.cardio);
    stats.bestLifts = Math.max(stats.bestLifts, day.values.lifts);
    if (CATEGORY_KEYS.every((category) => day.values[category] > 0)) stats.fullDays += 1;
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
  | "flag" | "flame" | "calendar" | "crown" | "medal" | "zap" | "layers" | "trophy"
  | "footprints" | "heart" | "dumbbell" | "star" | "rocket";

export type BadgeGroup = "first" | "streak" | "daily" | "cumulative" | "champion";

export const BADGE_GROUPS: ReadonlyArray<{ key: BadgeGroup; label: string }> = [
  { key: "first", label: "Getting started" },
  { key: "streak", label: "Streaks" },
  { key: "daily", label: "Daily milestones" },
  { key: "cumulative", label: "Cumulative milestones" },
  { key: "champion", label: "Final champions" },
];

type BadgeRule = {
  id: string;
  name: string;
  description: string;
  group: BadgeGroup;
  icon: BadgeIcon;
  target: number;
  value: (stats: Stats) => number;
};

/**
 * Every badge is worked out from the logged activity each time it is shown, so adding,
 * changing or removing a result awards or withdraws badges straight away. Nobody hands them out.
 */
export const BADGE_RULES: readonly BadgeRule[] = [
  { id: "first-log", name: "Off the Mark", description: "Log your first day", group: "first", icon: "flag", target: 1, value: (s) => s.daysLogged },
  { id: "all-rounder", name: "All-Rounder", description: "Log steps, cardio and weights on one day", group: "first", icon: "layers", target: 1, value: (s) => s.fullDays },
  { id: "streak-3", name: "Hat-trick", description: "Log 3 days in a row", group: "streak", icon: "flame", target: 3, value: (s) => s.bestStreak },
  { id: "streak-7", name: "Week Locked", description: "Log 7 days in a row", group: "streak", icon: "flame", target: 7, value: (s) => s.bestStreak },
  { id: "streak-14", name: "Fortnight Force", description: "Log 14 days in a row", group: "streak", icon: "flame", target: 14, value: (s) => s.bestStreak },
  { id: "streak-21", name: "Three-Week Wall", description: "Log 21 days in a row", group: "streak", icon: "flame", target: 21, value: (s) => s.bestStreak },
  { id: "full-month", name: "Full Lock In", description: "Log all 31 days", group: "streak", icon: "calendar", target: CHALLENGE_DAYS, value: (s) => s.daysLogged },
  { id: "steps-10k-day", name: "10K Day", description: "10,000 steps in a single day", group: "daily", icon: "footprints", target: 10_000, value: (s) => s.bestSteps },
  { id: "steps-20k-day", name: "20K Day", description: "20,000 steps in a single day", group: "daily", icon: "rocket", target: 20_000, value: (s) => s.bestSteps },
  { id: "cardio-60-day", name: "Hour of Power", description: "60 cardio minutes in a single day", group: "daily", icon: "heart", target: 60, value: (s) => s.bestCardio },
  { id: "lifts-500-day", name: "500 Club", description: "500 reps in a single day", group: "daily", icon: "dumbbell", target: 500, value: (s) => s.bestLifts },
  { id: "day-win", name: "Top Step", description: "Win a category for a day", group: "daily", icon: "crown", target: 1, value: (s) => s.wins },
  { id: "triple", name: "Triple Threat", description: "Score in all three categories on one day", group: "daily", icon: "zap", target: 1, value: (s) => s.tripleDays },
  { id: "wins-5", name: "Serial Winner", description: "Win 5 daily categories", group: "cumulative", icon: "crown", target: 5, value: (s) => s.wins },
  { id: "podiums-10", name: "Podium Regular", description: "Finish top three 10 times", group: "cumulative", icon: "medal", target: 10, value: (s) => s.podiums },
  { id: "steps-100k", name: "100K Club", description: "100,000 steps in total", group: "cumulative", icon: "footprints", target: 100_000, value: (s) => s.totals.steps },
  { id: "steps-300k", name: "Road Warrior", description: "300,000 steps in total", group: "cumulative", icon: "footprints", target: 300_000, value: (s) => s.totals.steps },
  { id: "cardio-500", name: "Engine Room", description: "500 cardio minutes in total", group: "cumulative", icon: "heart", target: 500, value: (s) => s.totals.cardio },
  { id: "cardio-1500", name: "Iron Lungs", description: "1,500 cardio minutes in total", group: "cumulative", icon: "heart", target: 1_500, value: (s) => s.totals.cardio },
  { id: "lifts-2500", name: "Rep Machine", description: "2,500 reps in total", group: "cumulative", icon: "dumbbell", target: 2_500, value: (s) => s.totals.lifts },
  { id: "lifts-7500", name: "Heavy Metal", description: "7,500 reps in total", group: "cumulative", icon: "dumbbell", target: 7_500, value: (s) => s.totals.lifts },
  { id: "points-100", name: "Century", description: "Reach 100 points", group: "cumulative", icon: "star", target: 100, value: (s) => s.points },
  { id: "points-250", name: "Quarter Thousand", description: "Reach 250 points", group: "cumulative", icon: "star", target: 250, value: (s) => s.points },
  { id: "points-500", name: "Half Thousand", description: "Reach 500 points", group: "cumulative", icon: "star", target: 500, value: (s) => s.points },
];

type ChampionRule = {
  id: string;
  name: string;
  description: string;
  icon: BadgeIcon;
  category: LeaderboardCategory;
  /** Lowest final rank that earns it. */
  within: number;
};

/** Decided by the final standings, so they are only awarded once the challenge has ended. */
export const CHAMPION_RULES: readonly ChampionRule[] = [
  { id: "champion-overall", name: "Lock In Champion", description: "Finish 1st overall", icon: "trophy", category: "all", within: 1 },
  { id: "podium-overall", name: "Final Podium", description: "Finish in the overall top three", icon: "medal", category: "all", within: 3 },
  { id: "champion-steps", name: "Steps Champion", description: "Finish 1st in steps", icon: "footprints", category: "steps", within: 1 },
  { id: "champion-cardio", name: "Cardio Champion", description: "Finish 1st in cardio", icon: "heart", category: "cardio", within: 1 },
  { id: "champion-lifts", name: "Weightlifting Champion", description: "Finish 1st in weightlifting", icon: "dumbbell", category: "lifts", within: 1 },
];

export type Badge = Omit<BadgeRule, "value"> & {
  current: number;
  earned: boolean;
  /** London date the badge was first reached, or null while locked. */
  earnedOn: string | null;
  /** Shown instead of a progress bar, for badges decided by standings. */
  note?: string;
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
  /** True once the challenge has ended and the standings are final. */
  final?: boolean;
};

type Shared = { scores: DailyScore[]; boards: Record<LeaderboardCategory, LeaderboardRow[]> };

/** Daily scores and standings are the same for everyone, so they are worked out once. */
function shareWork(athletes: Athlete[], entries: ActivityEntry[], through: string): Shared {
  const board = (category: LeaderboardCategory) =>
    buildLeaderboard({
      athletes,
      entries,
      view: "overall",
      category,
      date: through,
      week: getMonday(through),
      month: CHALLENGE_MONTH,
    });
  return {
    scores: getDailyScores(entries),
    boards: { all: board("all"), steps: board("steps"), cardio: board("cardio"), lifts: board("lifts") },
  };
}

export function buildProfile({
  athleteId,
  athletes,
  entries,
  through = DEFAULT_DATE,
  final = false,
}: BuildProfileOptions): Profile | null {
  const athlete = athletes.find((item) => item.id === athleteId);
  if (!athlete) return null;
  return profileFor(athlete, shareWork(athletes, entries, through), through, final);
}

/** Every athlete's profile in one pass, for recalculating all awards after a result changes. */
export function buildAllProfiles({
  athletes,
  entries,
  through = DEFAULT_DATE,
  final = false,
}: Omit<BuildProfileOptions, "athleteId">): Profile[] {
  const shared = shareWork(athletes, entries, through);
  return athletes.map((athlete) => profileFor(athlete, shared, through, final));
}

function profileFor(athlete: Athlete, shared: Shared, through: string, final: boolean): Profile {
  const athleteId = athlete.id;
  const scores = new Map<string, { value: number; rank: number; points: number }>();
  for (const score of shared.scores) {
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
    const rows = shared.boards[category];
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

  for (const rule of CHAMPION_RULES) {
    const position = positions[rule.category];
    const earned = final && position !== null && position.rank <= rule.within;
    const standing = position ? `${position.shared ? "=" : ""}P${position.rank}` : null;
    badges.push({
      id: rule.id,
      name: rule.name,
      description: rule.description,
      group: "champion",
      icon: rule.icon,
      target: 1,
      current: earned ? 1 : 0,
      earned,
      earnedOn: earned ? MAX_DATE : null,
      note: final
        ? standing ? `Finished ${standing}` : "Did not take part"
        : standing ? `Currently ${standing} · decided on 31 Jan` : "Decided on 31 Jan",
    });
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
