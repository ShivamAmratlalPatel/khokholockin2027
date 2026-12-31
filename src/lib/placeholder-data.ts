// Public roster and empty dashboard baseline. Never generate demonstration results for real participants.
export type Club = "MCR" | "LEI";
export type CategoryKey = "steps" | "cardio" | "lifts";

export const SAMPLE_DAY = 1;
export const SAMPLE_DATE_LABEL = "Friday 1 January";
export const ATHLETE_COUNT = 26;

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

export type SampleAthlete = {
  id: string;
  name: string;
  club: Club;
};

export type SampleActivity = {
  athleteId: string;
  date: string;
  category: CategoryKey;
  value: number;
};

// IDs match the approved Manchester participant records in Lovable Cloud.
export const SAMPLE_ATHLETES: SampleAthlete[] = [
  { id: "26709817-46f6-4819-a384-a1efd5f30325", name: "Arun", club: "MCR" },
  { id: "157fae19-dcc3-4d2c-b5ef-a92a3e04f659", name: "Ankush", club: "MCR" },
  { id: "da34ad50-a2b8-493b-981e-5476765e0cf3", name: "Arjun", club: "MCR" },
  { id: "055c04f9-dc2d-40ff-a058-55e07fa79f3b", name: "Dillon", club: "MCR" },
  { id: "7a4a3ae7-0dbb-4bf9-bc7d-5484fcf94a9f", name: "Deep", club: "MCR" },
  { id: "93d9ca73-9304-4431-8b33-76d245e50c05", name: "Dev Shah", club: "MCR" },
  { id: "d903363c-6c66-46ce-9ff8-abcba67489d5", name: "Dev Sharma", club: "MCR" },
  { id: "c0df0772-9f07-40fe-bcbb-443663c03b37", name: "Jahnavi", club: "MCR" },
  { id: "5a6e4188-54f3-410b-bd19-27311908b0f5", name: "Pashwa", club: "MCR" },
  { id: "e2f3c7c7-6b12-488c-aeae-a8fef7e63684", name: "Rishaan", club: "MCR" },
  { id: "1c05c170-22ac-44e7-9f3c-d64c4df1ae43", name: "Riyan", club: "MCR" },
  { id: "ff878acf-4564-4c11-85d5-e912a53643c0", name: "Rohan", club: "MCR" },
  { id: "e945efc0-41df-4ae5-aba5-5ff28660a460", name: "Sankar", club: "MCR" },
  { id: "556fd7cb-fa9b-4611-975d-4cf203cb8264", name: "Vishakh", club: "MCR" },
  { id: "7c584706-95d2-4e8f-9ab5-1fac731c1363", name: "Vishnu", club: "MCR" },
  { id: "83b7bd71-7f56-4a2a-8c5a-b2e7082c2e02", name: "Dheer", club: "MCR" },
  { id: "13671a91-975a-479d-8f91-a322bbd9af61", name: "Vraj", club: "MCR" },
  { id: "bb6de93a-ba6e-44ad-ad18-05592fcc41df", name: "Amshuman", club: "MCR" },
  { id: "2e969df8-22cb-474c-af95-e7b5f29e6c87", name: "Urav", club: "MCR" },
  { id: "715ad272-cafc-4e01-a8ff-802ff42f5296", name: "Archit", club: "MCR" },
  { id: "4873faa6-f3f6-4f95-97b8-2d49c3edca12", name: "Shayan", club: "MCR" },
  { id: "4da1d3d7-f3ac-4480-a83e-8c5e08bd8709", name: "Dhrush", club: "MCR" },
  { id: "c41b8a34-f453-424b-9946-8761fe3e7fbe", name: "Aaryan", club: "MCR" },
  { id: "60bd8f66-2a66-4cb8-98e9-28bc59be37ff", name: "Aadi", club: "MCR" },
  { id: "c7e43f70-40f5-4b4e-99a6-a35a465933ec", name: "Rishi", club: "MCR" },
  { id: "71c1a43c-cdf7-49e4-86b9-70db21f74a42", name: "Shivam", club: "MCR" },
];

export const SAMPLE_ACTIVITIES: SampleActivity[] = [];
