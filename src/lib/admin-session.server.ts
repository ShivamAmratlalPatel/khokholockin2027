import { createHash, timingSafeEqual } from "node:crypto";
import { useSession as readSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { ADMIN_PASSWORD_MIN, NOT_ADMIN, type AdminMe, type AdminResult } from "./admin";
import { BLOCKED, clearAttempts, takeAttempts } from "./attempts.server";
import { hashPasscode, verifyPasscode } from "./passcode.server";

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

/**
 * The only way into an administrator action: the work runs after the session check and
 * never before it. Every exported action in the admin*.server.ts files goes through here.
 */
export async function asAdmin<T extends object>(run: (admin: AdminMe) => Promise<AdminResult<T>>): Promise<AdminResult<T>> {
  const admin = await loadAdmin();
  if (!admin) return { ok: false, error: NOT_ADMIN };
  return run(admin);
}

export type AuditDetails = { [key: string]: Json };

export async function audit(admin: AdminMe, action: string, targetType: string, targetId: string | null, details: AuditDetails) {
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
