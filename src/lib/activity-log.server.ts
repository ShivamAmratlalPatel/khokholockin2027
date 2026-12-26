import { getRequestHeader, useSession as readSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  SIGNED_OUT,
  latestLoggableDate,
  type ChangeResult,
  type EntriesResult,
  type EntryInput,
  type LogEntry,
  type LogMe,
  type LogParticipant,
  type SaveResult,
  type SignInResult,
} from "./activity-log";
import { CHALLENGE_END } from "./challenge";
import type { ActivityEntry } from "./leaderboards";
import { hashPasscode, verifyPasscode } from "./passcode.server";
import { buildProfile, type Badge } from "./profiles";

type SessionData = { participantId?: string; version?: number };

const WRONG = "That name and passcode don't match.";
const BLOCKED = "Too many wrong tries. Wait 15 minutes, then try again.";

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
    .order("name");
  if (error) throw new Error("Could not load participants.");
  return data.map((row) => ({ id: row.id, name: row.name, club: toClub(row.club) }));
}

type SignedIn = LogMe & { version: number; passcodeHash: string };

/** The person comes from the encrypted session only, and is re-checked against the database every time. */
async function loadSignedIn(): Promise<SignedIn | null> {
  const session = await readSession<SessionData>(sessionConfig());
  const { participantId, version } = session.data;
  if (!participantId || typeof version !== "number") return null;
  const [person, secret] = await Promise.all([
    supabaseAdmin.from("participants").select("id, name, club, active").eq("id", participantId).maybeSingle(),
    supabaseAdmin
      .from("participant_secrets")
      .select("passcode_hash, must_change, session_version")
      .eq("participant_id", participantId)
      .maybeSingle(),
  ]);
  if (person.error || secret.error) throw new Error("Could not check the session.");
  if (!person.data?.active || !secret.data || secret.data.session_version !== version) {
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
  return me ? { participant: me.participant, mustChange: me.mustChange } : null;
}

/** Takes one attempt from each limit before any passcode is looked at. */
async function takeAttempts(participantId: string): Promise<string[] | null> {
  const address = getRequestHeader("cf-connecting-ip") ?? "none";
  const id = participantId.toLowerCase();
  const first = `person:${id}:${address}`;
  const second = `person:${id}`;
  const a = await supabaseAdmin.rpc("take_sign_in_attempt", { _key: first, _limit: 5, _window: "15 minutes" });
  if (a.error || a.data !== true) return null;
  const b = await supabaseAdmin.rpc("take_sign_in_attempt", { _key: second, _limit: 50, _window: "1 hour" });
  if (b.error || b.data !== true) return null;
  return [first, second];
}

async function clearAttempts(keys: string[]) {
  await supabaseAdmin.from("sign_in_attempts").delete().in("key", keys);
}

export async function signIn(participantId: string, passcode: string): Promise<SignInResult> {
  const keys = await takeAttempts(participantId);
  if (!keys) return { ok: false, error: BLOCKED };
  const [person, secret] = await Promise.all([
    supabaseAdmin.from("participants").select("id, active").eq("id", participantId).maybeSingle(),
    supabaseAdmin
      .from("participant_secrets")
      .select("passcode_hash, must_change, session_version")
      .eq("participant_id", participantId)
      .maybeSingle(),
  ]);
  if (person.error || secret.error) throw new Error("Could not check the passcode.");
  if (!person.data?.active || !secret.data) return { ok: false, error: WRONG };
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

export async function signOut(): Promise<void> {
  const session = await readSession<SessionData>(sessionConfig());
  await session.clear();
}

const ENTRY_COLUMNS = "activity_date, steps, cardio_minutes, lifting_reps, updated_at";
type EntryRow = { activity_date: string; steps: number; cardio_minutes: number; lifting_reps: number; updated_at: string };
const toEntry = (row: EntryRow): LogEntry => ({
  date: row.activity_date,
  steps: row.steps,
  cardio: row.cardio_minutes,
  lifts: row.lifting_reps,
  updatedAt: row.updated_at,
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
  return { ok: true, entries: data.map(toEntry), badges: await loadBadges(me.participant.id) };
}

/**
 * Badges are never stored: they are worked out from everyone's saved results on each read,
 * so any added, changed or removed result is reflected the next time they are loaded.
 */
async function loadBadges(participantId: string): Promise<Badge[]> {
  const athletes = (await listParticipants()).map((person) => ({ id: person.id, name: person.name, club: person.club }));
  const entries: ActivityEntry[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await supabaseAdmin
      .from("activities")
      .select("participant_id, activity_date, steps, cardio_minutes, lifting_reps")
      .order("id")
      .range(from, from + page - 1);
    if (error) throw new Error("Could not load results.");
    for (const row of data) {
      const base = { athleteId: row.participant_id, date: row.activity_date };
      if (row.steps > 0) entries.push({ ...base, category: "steps", value: row.steps });
      if (row.cardio_minutes > 0) entries.push({ ...base, category: "cardio", value: row.cardio_minutes });
      if (row.lifting_reps > 0) entries.push({ ...base, category: "lifts", value: row.lifting_reps });
    }
    if (data.length < page) break;
  }
  const now = new Date();
  const profile = buildProfile({
    athleteId: participantId,
    athletes,
    entries,
    through: latestLoggableDate(now),
    final: now.getTime() >= CHALLENGE_END,
  });
  return profile?.badges ?? [];
}

/** One row per person per day: saving a day that already has a row updates that row. */
export async function saveEntry(input: EntryInput): Promise<SaveResult> {
  const me = await loadReady();
  if (!me) return { ok: false, error: SIGNED_OUT };
  if (input.date > latestLoggableDate(new Date())) {
    return { ok: false, error: "That day hasn't happened yet." };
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
        updated_at: new Date().toISOString(),
      },
      { onConflict: "participant_id,activity_date" },
    )
    .select(ENTRY_COLUMNS)
    .single();
  if (error) throw new Error("Could not save the entry.");
  return { ok: true, entry: toEntry(data) };
}
