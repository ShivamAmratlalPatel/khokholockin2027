// Empty dashboard baseline. Never generate demonstration results for real participants.
export type Club = "MCR" | "LEI";
export type CategoryKey = "steps" | "cardio" | "lifts";

export const SAMPLE_DAY = 1;
export const SAMPLE_DATE_LABEL = "Friday 1 January";
export type Standing = {
  rank: number;
  name: string;
  club: Club;
  points: number;
  /** Places gained (+) or lost (-) since yesterday. */
  move: number;
  todayPoints: number;
};

export const TOP_FIVE: Standing[] = [];

export type DailyActivity = {
  key: CategoryKey;
  label: string;
  unit: string;
  total: number;
  average: number;
  logged: number;
  /** Change against yesterday's total, in percent. */
  change: number;
  /** Club-wide totals for the last seven days, oldest first. */
  trend: number[];
};

export const DAILY_ACTIVITY: DailyActivity[] = [
  { key: "steps", label: "Steps", unit: "steps", total: 0, average: 0, logged: 0, change: 0, trend: [0, 0, 0, 0, 0, 0, 0] },
  { key: "cardio", label: "Cardio", unit: "min", total: 0, average: 0, logged: 0, change: 0, trend: [0, 0, 0, 0, 0, 0, 0] },
  { key: "lifts", label: "Weights", unit: "reps", total: 0, average: 0, logged: 0, change: 0, trend: [0, 0, 0, 0, 0, 0, 0] },
];

export type CategoryLeader = {
  key: CategoryKey;
  label: string;
  name: string;
  club: Club;
  value: number;
  unit: string;
  runnerUp: string;
  margin: number;
};

export const CATEGORY_LEADERS: CategoryLeader[] = [];

export type SampleActivity = {
  athleteId: string;
  date: string;
  category: CategoryKey;
  value: number;
};

export const SAMPLE_ACTIVITIES: SampleActivity[] = [];
