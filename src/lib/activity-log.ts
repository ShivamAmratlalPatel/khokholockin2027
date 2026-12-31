import { z } from "zod";
import { ENTRY_LIMITS } from "./challenge";
import { EVIDENCE_CATEGORIES, type EvidenceChanges, type EvidenceUrls } from "./evidence";
import { MAX_DATE, MIN_DATE, addDays, getLondonDateKey, isDateKey } from "./leaderboards";
import type { Club } from "./placeholder-data";
import type { Badge } from "./profiles";

export const PASSCODE_MIN = 8;
export const PASSCODE_MAX = 128;

export type LogParticipant = { id: string; name: string; club: Club };
export type LogMe = { participant: LogParticipant; mustChange: boolean; googleLinked: boolean };
export type LogEntry = { date: string; steps: number; cardio: number; lifts: number; updatedAt: string; evidence: EvidenceUrls };

export type SignInResult = { ok: true; mustChange: boolean } | { ok: false; error: string };
export type ChangeResult = { ok: true } | { ok: false; error: string };
export type EntriesResult = { ok: true; entries: LogEntry[]; badges: Badge[] } | { ok: false; error: string };
export type SaveResult = { ok: true; entry: LogEntry } | { ok: false; error: string };

export const SIGNED_OUT = "Please sign in again.";

/** Latest challenge day that can hold results, used to bound achievements and the calendar. */
export function latestChallengeDate(now: Date): string {
  const today = getLondonDateKey(now);
  if (today < MIN_DATE || today > MAX_DATE) return MAX_DATE;
  return today;
}

/** Future days are never open for participant editing, including before the challenge starts. */
export function isFutureEntryDate(date: string, now: Date): boolean {
  return isDateKey(date) && date > getLondonDateKey(now);
}

/**
 * Participants can edit only today and yesterday in London, clipped to January.
 * On 1 February this still allows 31 January until that day's deadline passes.
 */
export function canEditEntryDate(date: string, now: Date): boolean {
  const today = getLondonDateKey(now);
  return (
    isDateKey(date) &&
    date >= MIN_DATE &&
    date <= MAX_DATE &&
    (date === today || date === addDays(today, -1))
  );
}

export function defaultLogDate(now: Date): string {
  const today = getLondonDateKey(now);
  if (today < MIN_DATE) return MIN_DATE;
  if (today > MAX_DATE) return MAX_DATE;
  return today;
}

const dateSchema = z
  .string()
  .refine((value) => isDateKey(value) && value >= MIN_DATE && value <= MAX_DATE, "Pick a day in January 2027.");

export const entryInputSchema = z.object({
  date: dateSchema,
  steps: z.number().int().min(0).max(ENTRY_LIMITS.steps),
  cardio: z.number().int().min(0).max(ENTRY_LIMITS.cardio),
  lifts: z.number().int().min(0).max(ENTRY_LIMITS.lifts),
});
export type EntryInput = z.infer<typeof entryInputSchema>;

export type SaveEntryPayload = { input: EntryInput; evidence: EvidenceChanges };

/** Accept the normal JSON payload and the multipart form used when evidence photos are attached. */
export function parseEntrySubmission(data: unknown): SaveEntryPayload {
  if (!(data instanceof FormData)) {
    return { input: entryInputSchema.parse(data), evidence: { files: {}, remove: {} } };
  }

  const number = (key: string) => {
    const value = data.get(key);
    return typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  };
  const input = entryInputSchema.parse({
    date: data.get("date"),
    steps: number("steps"),
    cardio: number("cardio"),
    lifts: number("lifts"),
  });
  const files: EvidenceChanges["files"] = {};
  const remove: EvidenceChanges["remove"] = {};
  for (const key of EVIDENCE_CATEGORIES) {
    const value = data.get(`${key}Evidence`);
    if (value instanceof File && value.size > 0) files[key] = value;
    else if (value !== null && typeof value !== "string")
      throw new Error("Evidence photos must be image files.");
    if (data.get(`remove-${key}`) === "true") remove[key] = true;
  }
  return { input, evidence: { files, remove } };
}

export const signInSchema = z.object({
  participantId: z.string().uuid(),
  passcode: z.string().min(1).max(PASSCODE_MAX),
});

export const changePasscodeSchema = z.object({
  current: z.string().min(1).max(PASSCODE_MAX),
  next: z.string().min(PASSCODE_MIN).max(PASSCODE_MAX),
});
