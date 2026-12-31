import { useSession as readSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  SIGNED_OUT,
  canEditEntryDate,
  type ChangeResult,
  type EntriesResult,
  type EntryInput,
  type LogEntry,
  type LogMe,
  type LogParticipant,
  type SaveResult,
  type SignInResult,
} from "./activity-log";
import { loadBadges, syncAchievementsQuietly } from "./achievements.server";
import { BLOCKED, clearAttempts, takeAttempts } from "./attempts.server";
import { hashPasscode, verifyPasscode } from "./passcode.server";
import { isGoogleUser, type GoogleAuthResult, type GoogleUserLike } from "./google-auth";
import {
  EVIDENCE_CATEGORIES,
  EVIDENCE_COLUMNS,
  emptyEvidence,
  type EvidenceChanges,
  type EvidencePathRow,
  type EvidenceUrls,
  validateEvidenceFile,
} from "./evidence";
import { publicEvidenceUrls, removeEvidence, uploadEvidenceFile } from "./evidence.server";
import type { CategoryKey } from "./placeholder-data";

type SessionData = { participantId?: string; version?: number };

const WRONG = "That name and passcode don't match.";

function sessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password || password.length < 32) throw new Error("SESSION_SECRET is missing.");
  return {
    password,
    name: "kkli-participant",
    maxAge: 60 * 60 * 24 * 35,
    // The preview runs in a frame, which only keeps partitioned SameSite=None cookies.
    cookie: { sameSite: "none" as const, secure: true, httpOnly: true, partitioned: true, path: "/" },
  };
}

const toClub = (club: string) => (club === "LEI" ? "LEI" : "MCR");

export async function listParticipants(): Promise<LogParticipant[]> {
  const { data, error } = await supabaseAdmin
    .from("participants")
    .select("id, name, club")
    .eq("active", true)
    .eq("approved", true)
    .order("name");
  if (error) throw new Error("Could not load participants.");
  return data.map((row) => ({ id: row.id, name: row.name, club: toClub(row.club) }));
}

type SignedIn = Omit<LogMe, "googleLinked"> & { version: number; passcodeHash: string };

/** The person comes from the encrypted session only, and is re-checked against the database every time. */
async function loadSignedIn(): Promise<SignedIn | null> {
  const session = await readSession<SessionData>(sessionConfig());
  const { participantId, version } = session.data;
  if (!participantId || typeof version !== "number") return null;
  const [person, secret] = await Promise.all([
    supabaseAdmin.from("participants").select("id, name, club, active, approved").eq("id", participantId).maybeSingle(),
    supabaseAdmin
      .from("participant_secrets")
      .select("passcode_hash, must_change, session_version")
      .eq("participant_id", participantId)
      .maybeSingle(),
  ]);
  if (person.error || secret.error) throw new Error("Could not check the session.");
  if (!person.data?.active || !person.data.approved || !secret.data || secret.data.session_version !== version) {
    await session.clear();
    return null;
  }
  return {
    participant: { id: person.data.id, name: person.data.name, club: toClub(person.data.club) },
    mustChange: secret.data.must_change,
    version,
    passcodeHash: secret.data.passcode_hash,
  };
}

export async function getMe(): Promise<LogMe | null> {
  const me = await loadSignedIn();
  if (!me) return null;
  const linked = await supabaseAdmin
    .from("participant_auth_accounts")
    .select("id")
    .eq("participant_id", me.participant.id)
    .eq("provider", "google")
    .maybeSingle();
  if (linked.error) throw new Error("Could not check Google sign-in.");
  return { participant: me.participant, mustChange: me.mustChange, googleLinked: linked.data !== null };
}

export async function signIn(participantId: string, passcode: string): Promise<SignInResult> {
  const keys = await takeAttempts(participantId);
  if (!keys) return { ok: false, error: BLOCKED };
  const [person, secret] = await Promise.all([
    supabaseAdmin.from("participants").select("id, active, approved").eq("id", participantId).maybeSingle(),
    supabaseAdmin
      .from("participant_secrets")
      .select("passcode_hash, must_change, session_version")
      .eq("participant_id", participantId)
      .maybeSingle(),
  ]);
  if (person.error || secret.error) throw new Error("Could not check the passcode.");
  if (!person.data?.active || !person.data.approved || !secret.data) return { ok: false, error: WRONG };
  if (!(await verifyPasscode(passcode, secret.data.passcode_hash))) return { ok: false, error: WRONG };
  await clearAttempts(keys);
  const session = await readSession<SessionData>(sessionConfig());
  await session.update({ participantId: person.data.id, version: secret.data.session_version });
  return { ok: true, mustChange: secret.data.must_change };
}

export async function changePasscode(current: string, next: string): Promise<ChangeResult> {
  const me = await loadSignedIn();
  if (!me) return { ok: false, error: SIGNED_OUT };
  const keys = await takeAttempts(me.participant.id);
  if (!keys) return { ok: false, error: BLOCKED };
  if (!(await verifyPasscode(current, me.passcodeHash))) {
    return { ok: false, error: "Your current passcode isn't right." };
  }
  if (next.normalize("NFKC") === current.normalize("NFKC")) {
    return { ok: false, error: "Choose a passcode that differs from the current one." };
  }
  const version = me.version + 1;
  const { data, error } = await supabaseAdmin
    .from("participant_secrets")
    .update({
      passcode_hash: await hashPasscode(next),
      must_change: false,
      session_version: version,
      updated_at: new Date().toISOString(),
    })
    .eq("participant_id", me.participant.id)
    .eq("session_version", me.version)
    .select("participant_id");
  if (error || data.length !== 1) throw new Error("Could not change the passcode.");
  await clearAttempts(keys);
  // Every other device is signed out by the new version; this one carries on.
  const session = await readSession<SessionData>(sessionConfig());
  await session.update({ participantId: me.participant.id, version });
  return { ok: true };
}

/**
 * Completes Google OAuth for an existing participant. A Google account alone never
 * creates a participant or chooses one by email: linking requires the participant
 * session established by their one-time passcode and personal passcode.
 */
export async function completeGoogleAuth(user: GoogleUserLike & { id: string }): Promise<GoogleAuthResult> {
  if (!isGoogleUser(user)) return { ok: false, error: "Please use Google to continue." };

  const me = await loadSignedIn();
  const existing = await supabaseAdmin
    .from("participant_auth_accounts")
    .select("participant_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (existing.error) throw new Error("Could not check the Google connection.");

  if (me) {
    if (me.mustChange) return { ok: false, error: "Choose your own passcode before connecting Google." };
    if (existing.data && existing.data.participant_id !== me.participant.id) {
      return { ok: false, error: "That Google account is already connected to another participant." };
    }
    const own = await supabaseAdmin
      .from("participant_auth_accounts")
      .select("auth_user_id")
      .eq("participant_id", me.participant.id)
      .eq("provider", "google")
      .maybeSingle();
    if (own.error) throw new Error("Could not check the Google connection.");
    if (own.data && own.data.auth_user_id !== user.id) {
      return { ok: false, error: "A different Google account is already connected. Ask an organiser to disconnect it first." };
    }
    if (existing.data) return { ok: true, status: "already-connected" };
    const { error } = await supabaseAdmin.from("participant_auth_accounts").insert({
      participant_id: me.participant.id,
      auth_user_id: user.id,
      provider: "google",
    });
    if (error) {
      if (error.code === "23505") return { ok: false, error: "That Google account is already connected. Please try again." };
      throw new Error("Could not connect Google.");
    }
    return { ok: true, status: "connected" };
  }

  if (!existing.data) {
    return { ok: false, error: "This Google account isn't connected yet. Sign in with your one-time passcode first, then connect Google." };
  }
  const [person, secret] = await Promise.all([
    supabaseAdmin.from("participants").select("id, active, approved").eq("id", existing.data.participant_id).maybeSingle(),
    supabaseAdmin.from("participant_secrets").select("session_version").eq("participant_id", existing.data.participant_id).maybeSingle(),
  ]);
  if (person.error || secret.error) throw new Error("Could not check the Google connection.");
  if (!person.data?.active || !person.data.approved || !secret.data) {
    return { ok: false, error: "This participant is not currently approved. Please contact an organiser." };
  }
  const session = await readSession<SessionData>(sessionConfig());
  await session.update({ participantId: person.data.id, version: secret.data.session_version });
  return { ok: true, status: "signed-in" };
}

export async function signOut(): Promise<void> {
  const session = await readSession<SessionData>(sessionConfig());
  await session.clear();
}

const ENTRY_COLUMNS =
  "activity_date, steps, cardio_minutes, lifting_reps, updated_at, steps_evidence_path, cardio_evidence_path, lifts_evidence_path";
type EntryRow = EvidencePathRow & {
  activity_date: string;
  steps: number;
  cardio_minutes: number;
  lifting_reps: number;
  updated_at: string;
};
const toEntry = (row: EntryRow, evidence: EvidenceUrls): LogEntry => ({
  date: row.activity_date,
  steps: row.steps,
  cardio: row.cardio_minutes,
  lifts: row.lifting_reps,
  updatedAt: row.updated_at,
  evidence,
});

async function loadReady(): Promise<SignedIn | null> {
  const me = await loadSignedIn();
  return me && !me.mustChange ? me : null;
}

export async function getMyEntries(): Promise<EntriesResult> {
  const me = await loadReady();
  if (!me) return { ok: false, error: SIGNED_OUT };
  const { data, error } = await supabaseAdmin
    .from("activities")
    .select(ENTRY_COLUMNS)
    .eq("participant_id", me.participant.id)
    .order("activity_date");
  if (error) throw new Error("Could not load entries.");
  const evidence = publicEvidenceUrls(data);
  const badges = await loadBadges(me.participant.id);
  return {
    ok: true,
    entries: data.map((row, index) => toEntry(row, evidence[index] ?? emptyEvidence())),
    badges,
  };
}

/** One row per person per day: saving a day that already has a row updates that row and its evidence. */
export async function saveEntry(
  input: EntryInput,
  changes: EvidenceChanges = { files: {}, remove: {} },
): Promise<SaveResult> {
  const me = await loadReady();
  if (!me) return { ok: false, error: SIGNED_OUT };
  if (!canEditEntryDate(input.date, new Date())) {
    return { ok: false, error: "This day is locked. Activity must be logged by the end of the following day to count." };
  }

  const existing = await supabaseAdmin
    .from("activities")
    .select(ENTRY_COLUMNS)
    .eq("participant_id", me.participant.id)
    .eq("activity_date", input.date)
    .maybeSingle();
  if (existing.error) throw new Error("Could not load the existing entry.");
  const current = existing.data;
  const nextPaths: Record<CategoryKey, string | null> = {
    steps: current?.steps_evidence_path ?? null,
    cardio: current?.cardio_evidence_path ?? null,
    lifts: current?.lifts_evidence_path ?? null,
  };

  for (const key of EVIDENCE_CATEGORIES) {
    const file = changes.files[key];
    if (!file) continue;
    const problem = validateEvidenceFile(file);
    if (problem) return { ok: false, error: problem };
  }

  const uploaded: string[] = [];
  const obsolete: string[] = [];
  try {
    for (const key of EVIDENCE_CATEGORIES) {
      const file = changes.files[key];
      const previous = current?.[EVIDENCE_COLUMNS[key]] ?? null;
      if (file) {
        const path = await uploadEvidenceFile(me.participant.id, input.date, key, file);
        uploaded.push(path);
        nextPaths[key] = path;
        if (previous) obsolete.push(previous);
      } else if (changes.remove[key] && previous) {
        nextPaths[key] = null;
        obsolete.push(previous);
      }
    }
  } catch {
    await removeEvidence(uploaded);
    return {
      ok: false,
      error: "The evidence photos couldn't be uploaded. Check the images and try again.",
    };
  }

  const { data, error } = await supabaseAdmin
    .from("activities")
    .upsert(
      {
        participant_id: me.participant.id,
        activity_date: input.date,
        steps: input.steps,
        cardio_minutes: input.cardio,
        lifting_reps: input.lifts,
        steps_evidence_path: nextPaths.steps,
        cardio_evidence_path: nextPaths.cardio,
        lifts_evidence_path: nextPaths.lifts,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "participant_id,activity_date" },
    )
    .select(ENTRY_COLUMNS)
    .single();
  if (error) {
    await removeEvidence(uploaded);
    throw new Error("Could not save the entry.");
  }

  await removeEvidence(obsolete);
  // Results changed, so everyone's stored awards are recalculated.
  await syncAchievementsQuietly();
  const evidence = publicEvidenceUrls([data]);
  return { ok: true, entry: toEntry(data, evidence[0] ?? emptyEvidence()) };
}
