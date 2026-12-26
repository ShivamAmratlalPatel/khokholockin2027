import { getRequestHeader } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Takes one attempt from each limit before any secret is looked at: 5 per 15 minutes
 * for this person from this network address, then 50 per hour for this person overall.
 * Returns the keys to clear after a correct secret, or null when no attempt is left.
 */
export async function takeAttempts(id: string): Promise<string[] | null> {
  const address = getRequestHeader("cf-connecting-ip") ?? "none";
  const first = `person:${id.toLowerCase()}:${address}`;
  const second = `person:${id.toLowerCase()}`;
  const a = await supabaseAdmin.rpc("take_sign_in_attempt", { _key: first, _limit: 5, _window: "15 minutes" });
  if (a.error || a.data !== true) return null;
  const b = await supabaseAdmin.rpc("take_sign_in_attempt", { _key: second, _limit: 50, _window: "1 hour" });
  if (b.error || b.data !== true) return null;
  return [first, second];
}

export async function clearAttempts(keys: string[]) {
  await supabaseAdmin.from("sign_in_attempts").delete().in("key", keys);
}

/** After an admin reset: every counter of that person, for all addresses. */
export async function clearAllAttempts(id: string) {
  await supabaseAdmin.from("sign_in_attempts").delete().like("key", `person:${id.toLowerCase()}%`);
}

export const BLOCKED = "Too many wrong tries. Wait 15 minutes, then try again.";
