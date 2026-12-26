import { z } from "zod";
import type { Club } from "./placeholder-data";

export const ADMIN_PASSWORD_MIN = 12;

export type AdminMe = { id: string; username: string };
export type AdminParticipant = {
  id: string;
  name: string;
  club: Club;
  approved: boolean;
  /** "none": no passcode yet, "one-time": still on the organiser's passcode, "own": chose their own. */
  passcode: "none" | "one-time" | "own";
  daysLogged: number;
};
export type AuditEntry = {
  id: string;
  at: string;
  admin: string;
  action: string;
  target: string;
};
export type AdminOverview = { participants: AdminParticipant[]; audit: AuditEntry[] };

export const NOT_ADMIN = "Please sign in as an administrator again.";
export type AdminResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export const adminSignInSchema = z.object({
  username: z.string().trim().min(3).max(40),
  password: z.string().min(1).max(200),
});
export const participantIdSchema = z.object({ participantId: z.string().uuid() });
export const setApprovedSchema = z.object({ participantId: z.string().uuid(), approved: z.boolean() });
export const addParticipantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the person's name.")
    .max(60, "Keep the name under 60 characters.")
    .regex(/^[\p{L}][\p{L} .'-]*$/u, "Use letters, spaces, hyphens and apostrophes only."),
  club: z.enum(["MCR", "LEI"]),
});
