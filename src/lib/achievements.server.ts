import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { defaultLogDate, latestChallengeDate } from "./activity-log";
import { CHALLENGE_END } from "./challenge";
import type { ActivityEntry, Athlete } from "./leaderboards";
import { buildAllProfiles, buildProfile, type Badge } from "./profiles";

const PAGE = 1000;

type PageResult<T> = { data: T[] | null; error: unknown };

/** The Data API caps each response, so read page by page until a short page. */
export async function readAll<T>(page: (from: number, to: number) => PromiseLike<PageResult<T>>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) throw new Error("Could not load results.");
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

/** Approved, active participants and all their saved results. */
async function loadResults(): Promise<{ athletes: Athlete[]; entries: ActivityEntry[] }> {
  const people = await readAll((from, to) =>
    supabaseAdmin.from("participants").select("id, name, club").eq("approved", true).eq("active", true).order("id").range(from, to),
  );
  const athletes: Athlete[] = people.map((row) => ({ id: row.id, name: row.name, club: row.club === "LEI" ? "LEI" : "MCR" }));
  const included = new Set(athletes.map((athlete) => athlete.id));
  const rows = await readAll((from, to) =>
    supabaseAdmin
      .from("activities")
      .select("participant_id, activity_date, steps, cardio_minutes, lifting_reps")
      .order("id")
      .range(from, to),
  );
  const entries: ActivityEntry[] = [];
  for (const row of rows) {
    if (!included.has(row.participant_id)) continue;
    const base = { athleteId: row.participant_id, date: row.activity_date };
    if (row.steps > 0) entries.push({ ...base, category: "steps", value: row.steps });
    if (row.cardio_minutes > 0) entries.push({ ...base, category: "cardio", value: row.cardio_minutes });
    if (row.lifting_reps > 0) entries.push({ ...base, category: "lifts", value: row.lifting_reps });
  }
  return { athletes, entries };
}

function timing() {
  const now = new Date();
  return { through: latestChallengeDate(now), final: now.getTime() >= CHALLENGE_END };
}

/** What the public pages show: results up to the current London day, and which day that is. */
export async function loadPublicResults(): Promise<{ today: string; final: boolean; entries: ActivityEntry[] }> {
  const today = defaultLogDate(new Date());
  const { entries } = await loadResults();
  return { today, final: timing().final, entries: entries.filter((entry) => entry.date <= today) };
}

/** One person's badges with progress, worked out from everyone's saved results. */
export async function loadBadges(participantId: string): Promise<Badge[]> {
  const { athletes, entries } = await loadResults();
  return buildProfile({ athleteId: participantId, athletes, entries, ...timing() })?.badges ?? [];
}

/**
 * Brings the stored awards in line with the results: adds badges that are now earned and
 * removes ones that no longer are. Runs after every saved result and every admin change.
 */
export async function syncAchievements(): Promise<{ awarded: number; withdrawn: number }> {
  const { athletes, entries } = await loadResults();
  const catalogue = await supabaseAdmin.from("achievements").select("id, code");
  if (catalogue.error) throw new Error("Could not load achievements.");
  const idByCode = new Map(catalogue.data.map((row) => [row.code, row.id]));

  const wanted = new Map<string, { participant_id: string; achievement_id: string; earned_on: string }>();
  for (const profile of buildAllProfiles({ athletes, entries, ...timing() })) {
    for (const badge of profile.badges) {
      const achievementId = idByCode.get(badge.id);
      if (!badge.earned || !badge.earnedOn || !achievementId) continue;
      wanted.set(`${profile.athlete.id}|${achievementId}`, {
        participant_id: profile.athlete.id,
        achievement_id: achievementId,
        earned_on: badge.earnedOn,
      });
    }
  }

  const stored = await readAll((from, to) =>
    supabaseAdmin
      .from("participant_achievements")
      .select("id, participant_id, achievement_id, earned_on")
      .order("id")
      .range(from, to),
  );
  const stale: string[] = [];
  for (const row of stored) {
    const key = `${row.participant_id}|${row.achievement_id}`;
    const match = wanted.get(key);
    // A changed earned date is re-awarded with the right day.
    if (match && match.earned_on === row.earned_on) wanted.delete(key);
    else stale.push(row.id);
  }

  for (let from = 0; from < stale.length; from += 200) {
    const { error } = await supabaseAdmin.from("participant_achievements").delete().in("id", stale.slice(from, from + 200));
    if (error) throw new Error("Could not withdraw achievements.");
  }
  const fresh = [...wanted.values()];
  for (let from = 0; from < fresh.length; from += 500) {
    const { error } = await supabaseAdmin
      .from("participant_achievements")
      .upsert(fresh.slice(from, from + 500), { onConflict: "participant_id,achievement_id" });
    if (error) throw new Error("Could not award achievements.");
  }
  return { awarded: fresh.length, withdrawn: stale.length };
}

/** A saved result must not fail because the awards could not be refreshed; the next change retries. */
export async function syncAchievementsQuietly() {
  try {
    await syncAchievements();
  } catch (error) {
    console.error("Achievement sync failed", error);
  }
}
