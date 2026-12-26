import { createHash, timingSafeEqual } from "node:crypto";
import { useSession as readSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { syncAchievements, syncAchievementsQuietly } from "./achievements.server";
import {
  ADMIN_PASSWORD_MIN,
  NOT_ADMIN,
  type AdminMe,
  type AdminOverview,
  type AdminResult,
} from "./admin";
import { BLOCKED, clearAllAttempts, clearAttempts, takeAttempts } from "./attempts.server";
import { hashPasscode, newOneTimePasscode, verifyPasscode } from "./passcode.server";
import type { Club } from "./placeholder-data";

type SessionData = { adminId?: string; version?: number };

const WRONG = "That name and password don't match.";
const FIRST_ADMIN = "admin";

// A separate cookie from the participant session, so neither can stand in for the other.
function sessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password || password.length < 32) throw new Error("SESSION_SECRET is missing.");
  return {
    password,
    name: "kkli-admin",
    maxAge: 60 * 60 * 8,
    cookie: { sameSite: "none" as const, secure: true, httpOnly: true, partitioned: true, path: "/" },
  };
}

/** The administrator comes from the encrypted session only and is re-checked against the database. */
async function loadAdmin(): Promise<AdminMe | null> {
  const session = await readSession<SessionData>(sessionConfig());
  const { adminId, version } = session.data;
  if (!adminId || typeof version !== "number") return null;
  const { data, error } = await supabaseAdmin
    .from("admin_users")
    .select("id, username, session_version")
    .eq("id", adminId)
    .maybeSingle();
  if (error) throw new Error("Could not check the session.");
  if (!data || data.session_version !== version) {
    await session.clear();
    return null;
  }
  return { id: data.id, username: data.username };
}

export async function getAdmin(): Promise<AdminMe | null> {
  return loadAdmin();
}

async function audit(admin: AdminMe, action: string, targetType: string, targetId: string | null, details: { [key: string]: Json }) {
  const { error } = await supabaseAdmin.from("audit_logs").insert({
    admin_id: admin.id,
    admin_username: admin.username,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
  if (error) throw new Error("Could not record the change.");
}

const sameText = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export async function adminSignIn(username: string, password: string): Promise<AdminResult> {
  const name = username.trim().toLowerCase();
  const keys = await takeAttempts(`admin:${name}`);
  if (!keys) return { ok: false, error: BLOCKED };

  const found = await supabaseAdmin
    .from("admin_users")
    .select("id, username, password_hash, session_version")
    .eq("username", name)
    .maybeSingle();
  if (found.error) throw new Error("Could not check the password.");
  let admin = found.data;

  if (!admin && name === FIRST_ADMIN) {
    // First sign-in: the typed password is checked once against the secret the owner entered,
    // then only its hash is kept in the database.
    const secret = process.env["ADMIN_PASSWORD"];
    if (!secret || secret.length < ADMIN_PASSWORD_MIN) {
      return { ok: false, error: `The administrator password is not set, or is shorter than ${ADMIN_PASSWORD_MIN} characters.` };
    }
    if (!sameText(password, secret)) return { ok: false, error: WRONG };
    const created = await supabaseAdmin
      .from("admin_users")
      .insert({ username: FIRST_ADMIN, password_hash: await hashPasscode(password) })
      .select("id, username, password_hash, session_version")
      .single();
    if (created.error) throw new Error("Could not set up the administrator.");
    admin = created.data;
    await audit({ id: admin.id, username: admin.username }, "admin.created", "admin", admin.id, {});
  } else if (!admin || !(await verifyPasscode(password, admin.password_hash))) {
    return { ok: false, error: WRONG };
  }

  await clearAttempts(keys);
  const session = await readSession<SessionData>(sessionConfig());
  await session.update({ adminId: admin.id, version: admin.session_version });
  return { ok: true };
}

export async function adminSignOut(): Promise<void> {
  const session = await readSession<SessionData>(sessionConfig());
  await session.clear();
}

const toClub = (club: string): Club => (club === "LEI" ? "LEI" : "MCR");

export async function adminOverview(): Promise<AdminResult<AdminOverview>> {
  const admin = await loadAdmin();
  if (!admin) return { ok: false, error: NOT_ADMIN };
  const [people, secrets, days, logs] = await Promise.all([
    supabaseAdmin.from("participants").select("id, name, club, approved").order("name"),
    supabaseAdmin.from("participant_secrets").select("participant_id, must_change"),
    supabaseAdmin.from("activities").select("participant_id").order("id").range(0, 4999),
    supabaseAdmin
      .from("audit_logs")
      .select("id, created_at, admin_username, action, details")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  if (people.error || secrets.error || days.error || logs.error) throw new Error("Could not load the overview.");
  const mustChange = new Map(secrets.data.map((row) => [row.participant_id, row.must_change]));
  const logged = new Map<string, number>();
  for (const row of days.data) logged.set(row.participant_id, (logged.get(row.participant_id) ?? 0) + 1);
  return {
    ok: true,
    participants: people.data.map((row) => ({
      id: row.id,
      name: row.name,
      club: toClub(row.club),
      approved: row.approved,
      passcode: !mustChange.has(row.id) ? "none" : mustChange.get(row.id) ? "one-time" : "own",
      daysLogged: logged.get(row.id) ?? 0,
    })),
    audit: logs.data.map((row) => {
      const details = row.details;
      const name = details && typeof details === "object" && !Array.isArray(details) ? details["name"] : undefined;
      return {
        id: row.id,
        at: row.created_at,
        admin: row.admin_username,
        action: row.action,
        target: typeof name === "string" ? name : "",
      };
    }),
  };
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

export async function adminResetPasscode(participantId: string): Promise<AdminResult<{ name: string; passcode: string }>> {
  const admin = await loadAdmin();
  if (!admin) return { ok: false, error: NOT_ADMIN };
  const person = await supabaseAdmin.from("participants").select("id, name").eq("id", participantId).maybeSingle();
  if (person.error) throw new Error("Could not load the participant.");
  if (!person.data) return { ok: false, error: "That participant no longer exists." };
  const passcode = await issuePasscode(person.data.id);
  // The passcode itself is never written to the log.
  await audit(admin, "participant.passcode_reset", "participant", person.data.id, { name: person.data.name });
  return { ok: true, name: person.data.name, passcode };
}

export async function adminSetApproved(participantId: string, approved: boolean): Promise<AdminResult> {
  const admin = await loadAdmin();
  if (!admin) return { ok: false, error: NOT_ADMIN };
  const { data, error } = await supabaseAdmin
    .from("participants")
    .update({ approved })
    .eq("id", participantId)
    .select("id, name")
    .maybeSingle();
  if (error) throw new Error("Could not change the participant.");
  if (!data) return { ok: false, error: "That participant no longer exists." };
  await audit(admin, approved ? "participant.approved" : "participant.unapproved", "participant", data.id, { name: data.name });
  await syncAchievementsQuietly();
  return { ok: true };
}

export async function adminAddParticipant(name: string, club: Club): Promise<AdminResult<{ name: string; passcode: string }>> {
  const admin = await loadAdmin();
  if (!admin) return { ok: false, error: NOT_ADMIN };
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
}

export async function adminRecalculate(): Promise<AdminResult<{ awarded: number; withdrawn: number }>> {
  const admin = await loadAdmin();
  if (!admin) return { ok: false, error: NOT_ADMIN };
  const result = await syncAchievements();
  await audit(admin, "achievements.recalculated", "achievements", null, result);
  return { ok: true, ...result };
}
