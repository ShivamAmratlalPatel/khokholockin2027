import { z } from "zod";
import { ENTRY_LIMITS } from "./challenge";
import { MAX_DATE, MIN_DATE, isDateKey } from "./leaderboards";
import type { Club } from "./placeholder-data";
import type { EvidenceUrls } from "./evidence";

export const ADMIN_PASSWORD_MIN = 12;
export const ADMIN_PAGE_SIZE = 50;

export type AdminMe = { id: string; username: string };
export type AdminParticipant = {
  id: string;
  name: string;
  club: Club;
  approved: boolean;
  active: boolean;
  /** "none": no passcode yet, "one-time": still on the organiser's passcode, "own": chose their own. */
  passcode: "none" | "one-time" | "own";
  googleLinked: boolean;
  daysLogged: number;
};
export type AuditEntry = {
  id: string;
  at: string;
  admin: string;
  action: string;
  target: string;
  note: string;
};
export type AdminResultRow = {
  id: string;
  participantId: string;
  name: string;
  club: Club;
  date: string;
  steps: number;
  cardio: number;
  lifts: number;
  updatedAt: string;
  evidence: EvidenceUrls;
};
export type DayStats = { date: string; submissions: number; steps: number; cardio: number; lifts: number };
export type AdminStats = {
  participants: number;
  activeParticipants: number;
  peopleLogged: number;
  daily: DayStats[];
};
export type AdminAnnouncement = { id: string; title: string; body: string; published: boolean; updatedAt: string };
export type PublicAnnouncement = { id: string; title: string; body: string; at: string };
export type ExportData = {
  participants: { name: string; club: Club; approved: boolean; active: boolean; daysLogged: number }[];
  results: { name: string; club: Club; date: string; steps: number; cardio: number; lifts: number; updatedAt: string }[];
};

export const NOT_ADMIN = "Please sign in as an administrator again.";
export type AdminResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter the person's name.")
  .max(60, "Keep the name under 60 characters.")
  .regex(/^[\p{L}][\p{L} .'-]*$/u, "Use letters, spaces, hyphens and apostrophes only.");
const clubSchema = z.enum(["MCR", "LEI"]);
const dateSchema = z.string().refine((value) => isDateKey(value) && value >= MIN_DATE && value <= MAX_DATE, "Pick a day in January 2027.");
const pageSchema = z.number().int().min(1).max(10_000);

export const adminSignInSchema = z.object({
  username: z.string().trim().min(3).max(40),
  password: z.string().min(1).max(200),
});
export const participantIdSchema = z.object({ participantId: z.string().uuid() });
export const setApprovedSchema = z.object({ participantId: z.string().uuid(), approved: z.boolean() });
export const setActiveSchema = z.object({ participantId: z.string().uuid(), active: z.boolean() });
export const addParticipantSchema = z.object({ name: nameSchema, club: clubSchema });
export const editParticipantSchema = z.object({ participantId: z.string().uuid(), name: nameSchema, club: clubSchema });

export const resultsQuerySchema = z.object({
  date: dateSchema.optional(),
  participantId: z.string().uuid().optional(),
  page: pageSchema,
});
export type ResultsQuery = z.infer<typeof resultsQuerySchema>;
export const resultIdSchema = z.object({ resultId: z.string().uuid() });
export const correctResultSchema = z.object({
  resultId: z.string().uuid(),
  steps: z.number().int().min(0).max(ENTRY_LIMITS.steps),
  cardio: z.number().int().min(0).max(ENTRY_LIMITS.cardio),
  lifts: z.number().int().min(0).max(ENTRY_LIMITS.lifts),
});
export type ResultCorrection = z.infer<typeof correctResultSchema>;

export const announcementSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Give the announcement a title.").max(120, "Keep the title under 120 characters."),
  body: z.string().trim().min(1, "Write the announcement.").max(2000, "Keep the announcement under 2,000 characters."),
  published: z.boolean(),
});
export type AnnouncementInput = z.infer<typeof announcementSchema>;
export const announcementIdSchema = z.object({ id: z.string().uuid() });
export const auditQuerySchema = z.object({ page: pageSchema });

/** Month figures from the per-day rows, so the page and its tests share one calculation. */
export function summariseStats(daily: DayStats[]) {
  const total = { submissions: 0, steps: 0, cardio: 0, lifts: 0 };
  let busiest: DayStats | null = null;
  for (const day of daily) {
    total.submissions += day.submissions;
    total.steps += day.steps;
    total.cardio += day.cardio;
    total.lifts += day.lifts;
    if (!busiest || day.submissions > busiest.submissions) busiest = day;
  }
  const perEntry = (value: number) => (total.submissions > 0 ? Math.round(value / total.submissions) : 0);
  return {
    ...total,
    daysWithResults: daily.length,
    busiest,
    average: { steps: perEntry(total.steps), cardio: perEntry(total.cardio), lifts: perEntry(total.lifts) },
  };
}
