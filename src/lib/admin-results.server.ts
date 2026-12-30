import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { readAll, syncAchievementsQuietly } from "./achievements.server";
import {
  ADMIN_PAGE_SIZE,
  type AdminResult,
  type AdminResultRow,
  type AdminStats,
  type ExportData,
  type ResultCorrection,
  type ResultsQuery,
} from "./admin";
import { asAdmin, audit } from "./admin-session.server";
import type { Club } from "./placeholder-data";
import { emptyEvidence } from "./evidence";
import { publicEvidenceUrls, removeEvidence } from "./evidence.server";

// Saved results, statistics and exports. Every export runs inside asAdmin.

const toClub = (club: string): Club => (club === "LEI" ? "LEI" : "MCR");
const GONE = "That result no longer exists.";
const COLUMNS = "id, participant_id, activity_date, steps, cardio_minutes, lifting_reps, updated_at, steps_evidence_path, cardio_evidence_path, lifts_evidence_path, participants!inner(name, club)";

export function adminResults(query: ResultsQuery): Promise<AdminResult<{ results: AdminResultRow[]; total: number }>> {
  return asAdmin(async () => {
    const from = (query.page - 1) * ADMIN_PAGE_SIZE;
    let request = supabaseAdmin.from("activities").select(COLUMNS, { count: "exact" });
    if (query.date) request = request.eq("activity_date", query.date);
    if (query.participantId) request = request.eq("participant_id", query.participantId);
    const { data, error, count } = await request
      .order("activity_date", { ascending: false })
      .order("id")
      .range(from, from + ADMIN_PAGE_SIZE - 1);
    if (error) throw new Error("Could not load the results.");
    const evidence = publicEvidenceUrls(data);
    return {
      ok: true,
      total: count ?? data.length,
      results: data.map((row, index) => ({
        id: row.id,
        participantId: row.participant_id,
        name: row.participants.name,
        club: toClub(row.participants.club),
        date: row.activity_date,
        steps: row.steps,
        cardio: row.cardio_minutes,
        lifts: row.lifting_reps,
        updatedAt: row.updated_at,
        evidence: evidence[index] ?? emptyEvidence(),
      })),
    };
  });
}

async function loadResult(resultId: string) {
  const { data, error } = await supabaseAdmin.from("activities").select(COLUMNS).eq("id", resultId).maybeSingle();
  if (error) throw new Error("Could not load the result.");
  return data;
}

export function adminCorrectResult(input: ResultCorrection): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const before = await loadResult(input.resultId);
    if (!before) return { ok: false, error: GONE };
    const { error } = await supabaseAdmin
      .from("activities")
      .update({ steps: input.steps, cardio_minutes: input.cardio, lifting_reps: input.lifts })
      .eq("id", input.resultId);
    if (error) throw new Error("Could not correct the result.");
    await audit(admin, "result.corrected", "result", input.resultId, {
      name: before.participants.name,
      date: before.activity_date,
      before: { steps: before.steps, cardio: before.cardio_minutes, lifts: before.lifting_reps },
      after: { steps: input.steps, cardio: input.cardio, lifts: input.lifts },
    });
    // Results changed, so everyone's stored awards are recalculated.
    await syncAchievementsQuietly();
    return { ok: true };
  });
}

export function adminDeleteResult(resultId: string): Promise<AdminResult> {
  return asAdmin(async (admin) => {
    const before = await loadResult(resultId);
    if (!before) return { ok: false, error: GONE };
    const { error } = await supabaseAdmin.from("activities").delete().eq("id", resultId);
    if (error) throw new Error("Could not delete the result.");
    await removeEvidence([before.steps_evidence_path, before.cardio_evidence_path, before.lifts_evidence_path]);
    // The deleted numbers stay in the log, so a mistake can be put right by hand.
    await audit(admin, "result.deleted", "result", resultId, {
      name: before.participants.name,
      date: before.activity_date,
      steps: before.steps,
      cardio: before.cardio_minutes,
      lifts: before.lifting_reps,
    });
    await syncAchievementsQuietly();
    return { ok: true };
  });
}

const statsSchema = z.object({
  participants: z.number(),
  active_participants: z.number(),
  people_logged: z.number(),
  daily: z.array(z.object({ date: z.string(), submissions: z.number(), steps: z.number(), cardio: z.number(), lifts: z.number() })),
});

/** Totals are added up in the database, over every saved result. */
export function adminStatistics(): Promise<AdminResult<{ stats: AdminStats }>> {
  return asAdmin(async () => {
    const { data, error } = await supabaseAdmin.rpc("admin_statistics");
    if (error) throw new Error("Could not load the statistics.");
    const parsed = statsSchema.parse(data);
    return {
      ok: true,
      stats: {
        participants: parsed.participants,
        activeParticipants: parsed.active_participants,
        peopleLogged: parsed.people_logged,
        daily: parsed.daily,
      },
    };
  });
}

/** Everything for the export files. Passcodes and their hashes are never part of it. */
export function adminExport(): Promise<AdminResult<{ data: ExportData }>> {
  return asAdmin(async (admin) => {
    const [people, rows] = await Promise.all([
      readAll((from, to) => supabaseAdmin.from("participants").select("id, name, club, approved, active").order("name").order("id").range(from, to)),
      readAll((from, to) =>
        supabaseAdmin
          .from("activities")
          .select("participant_id, activity_date, steps, cardio_minutes, lifting_reps, updated_at")
          .order("activity_date")
          .order("id")
          .range(from, to),
      ),
    ]);
    const byId = new Map(people.map((row) => [row.id, row]));
    const logged = new Map<string, number>();
    const results: ExportData["results"] = [];
    for (const row of rows) {
      const person = byId.get(row.participant_id);
      if (!person) continue;
      logged.set(person.id, (logged.get(person.id) ?? 0) + 1);
      results.push({
        name: person.name,
        club: toClub(person.club),
        date: row.activity_date,
        steps: row.steps,
        cardio: row.cardio_minutes,
        lifts: row.lifting_reps,
        updatedAt: row.updated_at,
      });
    }
    await audit(admin, "export.prepared", "export", null, { participants: people.length, results: results.length });
    return {
      ok: true,
      data: {
        participants: people.map((row) => ({
          name: row.name,
          club: toClub(row.club),
          approved: row.approved,
          active: row.active,
          daysLogged: logged.get(row.id) ?? 0,
        })),
        results,
      },
    };
  });
}
