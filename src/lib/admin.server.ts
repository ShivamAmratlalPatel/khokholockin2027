import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { readAll, syncAchievements, syncAchievementsQuietly } from "./achievements.server";
import { ADMIN_PAGE_SIZE, type AdminParticipant, type AdminResult, type AuditEntry } from "./admin";
import { asAdmin, audit } from "./admin-session.server";
import { clearAllAttempts } from "./attempts.server";
import { fmt, shortDate } from "./format";
import { hashPasscode, newOneTimePasscode } from "./passcode.server";
import type { Club } from "./placeholder-data";

// Participant, badge and audit-log actions. Every export runs inside asAdmin.

const toClub = (club: string): Club => (club === "LEI" ? "LEI" : "MCR");
const GONE = "That participant no longer exists.";

export function adminParticipants(): Promise<AdminResult<{ participants: AdminParticipant[] }>> {
  return asAdmin(async () => {
    const [people, secrets, days, links] = await Promise.all([
      readAll((from, to) => supabaseAdmin.from("participants").select("id, name, club, approved, active").order("name").order("id").range(from, to)),
      readAll((from, to) => supabaseAdmin.from("participant_secrets").select("participant_id, must_change").order("participant_id").range(from, to)),
      readAll((from, to) => supabaseAdmin.from("activities").select("participant_id").order("id").range(from, to)),
      readAll((from, to) => supabaseAdmin.from("participant_auth_accounts").select("participant_id").eq("provider", "google").order("participant_id").range(from, to)),
    ]);
    const mustChange = new Map(secrets.map((row) => [row.participant_id, row.must_change]));
    const googleLinked = new Set(links.map((row) => row.participant_id));
    const logged = new Map<string, number>();
    for (const row of days) logged.set(row.participant_id, (logged.get(row.participant_id) ?? 0) + 1);
    return {
      ok: true,
      participants: people.map((row) => ({
        id: row.id,
        name: row.name,
        club: toClub(row.club),
        approved: row.approved,
        active: row.active,
        passcode: !mustChange.has(row.id) ? "none" : mustChange.get(row.id) ? "one-time" : "own",
        googleLinked: googleLinked.has(row.id),
        daysLogged: logged.get(row.id) ?? 0,
      })),
    };
  });
}

/** New one-time passcode: old sessions end, attempt counters clear, and the person must choose their own again. */
async function issuePasscode(participantId: string): Promise<string> {
  const current = await supabaseAdmin
    .from("participant_secrets")
    .select("session_version")
    .eq("participant_id", participantId)
    .maybeSingle();
  if (current.error) throw new Error("Could not reset the passcode.");
  const passcode = newOneTimePasscode();
  const { error } = await supabaseAdmin.from("participant_secrets").upsert(
    {
      participant_id: participantId,
      passcode_hash: await hashPasscode(passcode),
      must_change: true,
      session_version: (current.data?.session_version ?? 0) + 1,
    },
    { onConflict: "participant_id" },
  );
  if (error) throw new Error("Could not reset the passcode.");
  await clearAllAttempts(participantId);
  return passcode;
}

export function adminResetPasscode(participantId: string): Promise<AdminResult<{ name: string; passcode: string }>> {
  return asAdmin<{ name: string; passcode: string }>(async (admin) => {
    const person = await supabaseAdmin.from("participants").select("id, name").eq("id", participantId).maybeSingle();
    if (person.error) throw new Error("Could not load the participant.");
    if (!person.data) return { ok: false, error: GONE };
    const passcode = await issuePasscode(person.data.id);
    // The passcode itself is never written to the log.
    await audit(admin, "participant.passcode_reset", "participant", person.data.id, { name: person.data.name });
    return { ok: true, name: person.data.name, passcode };
  });
}

/** Removes only the Google link; the participant, results and personal passcode remain. */
export function adminDisconnectGoogle(participantId: string): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const person = await supabaseAdmin.from("participants").select("id, name").eq("id", participantId).maybeSingle();
    if (person.error) throw new Error("Could not load the participant.");
    if (!person.data) return { ok: false, error: GONE };
    const { error } = await supabaseAdmin
      .from("participant_auth_accounts")
      .delete()
      .eq("participant_id", participantId)
      .eq("provider", "google");
    if (error) throw new Error("Could not disconnect Google.");
    await audit(admin, "participant.google_disconnected", "participant", participantId, { name: person.data.name });
    return { ok: true };
  });
}

export function adminSetApproved(participantId: string, approved: boolean): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const { data, error } = await supabaseAdmin
      .from("participants")
      .update({ approved })
      .eq("id", participantId)
      .select("id, name")
      .maybeSingle();
    if (error) throw new Error("Could not change the participant.");
    if (!data) return { ok: false, error: GONE };
    await audit(admin, approved ? "participant.approved" : "participant.unapproved", "participant", data.id, { name: data.name });
    await syncAchievementsQuietly();
    return { ok: true };
  });
}

/** A deactivated person cannot sign in and leaves the public pages; their results are kept. */
export function adminSetActive(participantId: string, active: boolean): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const { data, error } = await supabaseAdmin
      .from("participants")
      .update({ active })
      .eq("id", participantId)
      .select("id, name")
      .maybeSingle();
    if (error) throw new Error("Could not change the participant.");
    if (!data) return { ok: false, error: GONE };
    await audit(admin, active ? "participant.reactivated" : "participant.deactivated", "participant", data.id, { name: data.name });
    await syncAchievementsQuietly();
    return { ok: true };
  });
}

export function adminEditParticipant(participantId: string, name: string, club: Club): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const before = await supabaseAdmin.from("participants").select("id, name, club").eq("id", participantId).maybeSingle();
    if (before.error) throw new Error("Could not load the participant.");
    if (!before.data) return { ok: false, error: GONE };
    const { error } = await supabaseAdmin.from("participants").update({ name, club }).eq("id", participantId);
    if (error) {
      if (error.code === "23505") return { ok: false, error: "Someone with that name is already on the list." };
      throw new Error("Could not change the participant.");
    }
    await audit(admin, "participant.edited", "participant", participantId, {
      name,
      before: { name: before.data.name, club: before.data.club },
      after: { name, club },
    });
    return { ok: true };
  });
}

export function adminAddParticipant(name: string, club: Club): Promise<AdminResult<{ name: string; passcode: string }>> {
  return asAdmin<{ name: string; passcode: string }>(async (admin) => {
    const created = await supabaseAdmin
      .from("participants")
      .insert({ name, club, approved: true })
      .select("id, name")
      .single();
    if (created.error) {
      if (created.error.code === "23505") return { ok: false, error: "Someone with that name is already on the list." };
      throw new Error("Could not add the participant.");
    }
    const passcode = await issuePasscode(created.data.id);
    await audit(admin, "participant.added", "participant", created.data.id, { name: created.data.name, club });
    return { ok: true, name: created.data.name, passcode };
  });
}

export function adminRecalculate(): Promise<AdminResult<{ awarded: number; withdrawn: number }>> {
  return asAdmin(async (admin) => {
    const result = await syncAchievements();
    await audit(admin, "achievements.recalculated", "achievements", null, result);
    return { ok: true, ...result };
  });
}

const LABELS: Record<string, string> = { steps: "steps", cardio: "cardio", lifts: "reps", name: "name", club: "club", title: "title", published: "published" };
const isRecord = (value: Json | undefined): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const show = (value: Json | undefined) => (typeof value === "number" ? fmt(value) : typeof value === "boolean" ? (value ? "yes" : "no") : String(value ?? "—"));

/** Who or what a logged change was about, and what changed, in plain words. */
function describe(details: Json): { target: string; note: string } {
  if (!isRecord(details)) return { target: "", note: "" };
  const name = details["name"] ?? details["title"];
  const notes: string[] = [];
  const date = details["date"];
  if (typeof date === "string") notes.push(shortDate(date));
  const before = details["before"];
  const after = details["after"];
  if (isRecord(before) && isRecord(after)) {
    for (const [key, label] of Object.entries(LABELS)) {
      if (key in after && before[key] !== after[key]) notes.push(`${label} ${show(before[key])} → ${show(after[key])}`);
    }
  } else {
    for (const key of ["steps", "cardio", "lifts"]) {
      if (typeof details[key] === "number") notes.push(`${LABELS[key] ?? key} ${show(details[key])}`);
    }
  }
  return { target: typeof name === "string" ? name : "", note: notes.join(" · ") };
}

export function adminAuditLog(page: number): Promise<AdminResult<{ entries: AuditEntry[]; total: number }>> {
  return asAdmin(async () => {
    const from = (page - 1) * ADMIN_PAGE_SIZE;
    const { data, error, count } = await supabaseAdmin
      .from("audit_logs")
      .select("id, created_at, admin_username, action, details", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + ADMIN_PAGE_SIZE - 1);
    if (error) throw new Error("Could not load the audit log.");
    return {
      ok: true,
      total: count ?? data.length,
      entries: data.map((row) => ({ id: row.id, at: row.created_at, admin: row.admin_username, action: row.action, ...describe(row.details) })),
    };
  });
}
