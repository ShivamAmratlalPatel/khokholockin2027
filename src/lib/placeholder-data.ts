// Sample data for the dashboard design. Replaced by live data once activity logging is built.
export type Club = "MCR" | "LEI";
export type CategoryKey = "steps" | "cardio" | "lifts";

export const SAMPLE_DAY = 12;
export const SAMPLE_DATE_LABEL = "Tuesday 12 January";
export const ATHLETE_COUNT = 38;

export type Standing = {
  rank: number;
  name: string;
  club: Club;
  points: number;
  /** Places gained (+) or lost (-) since yesterday. */
  move: number;
  todayPoints: number;
};

export const TOP_FIVE: Standing[] = [
  { rank: 1, name: "Aarav Mehta", club: "MCR", points: 512, move: 0, todayPoints: 58 },
  { rank: 2, name: "Priya Desai", club: "LEI", points: 498, move: 1, todayPoints: 61 },
  { rank: 3, name: "Callum Hughes", club: "MCR", points: 471, move: -1, todayPoints: 43 },
  { rank: 4, name: "Sana Iqbal", club: "LEI", points: 455, move: 2, todayPoints: 51 },
  { rank: 5, name: "Rohan Kulkarni", club: "MCR", points: 437, move: 0, todayPoints: 40 },
];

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
  {
    key: "steps",
    label: "Steps",
    unit: "steps",
    total: 412_860,
    average: 13_318,
    logged: 31,
    change: 6,
    trend: [351_200, 378_940, 402_310, 366_480, 395_720, 389_450, 412_860],
  },
  {
    key: "cardio",
    label: "Cardio",
    unit: "min",
    total: 1_845,
    average: 59,
    logged: 31,
    change: -3,
    trend: [1_520, 1_710, 1_640, 1_980, 1_760, 1_902, 1_845],
  },
  {
    key: "lifts",
    label: "Weights",
    unit: "reps",
    total: 9_420,
    average: 304,
    logged: 31,
    change: 11,
    trend: [7_150, 8_020, 7_640, 8_810, 8_230, 8_486, 9_420],
  },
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

export const CATEGORY_LEADERS: CategoryLeader[] = [
  { key: "steps", label: "Steps", name: "Priya Desai", club: "LEI", value: 24_310, unit: "steps", runnerUp: "Aarav Mehta", margin: 1_140 },
  { key: "cardio", label: "Cardio", name: "Callum Hughes", club: "MCR", value: 110, unit: "min", runnerUp: "Sana Iqbal", margin: 15 },
  { key: "lifts", label: "Weightlifting", name: "Rohan Kulkarni", club: "MCR", value: 720, unit: "reps", runnerUp: "Aarav Mehta", margin: 60 },
];
