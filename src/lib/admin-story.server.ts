import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { readAll } from "./achievements.server";
import { asAdmin } from "./admin-session.server";
import type { AdminResult } from "./admin";
import type { Athlete } from "./leaderboards";
import { buildStoryData, type StoryData, type StoryResult } from "./story";

/** Read-only, but still private: asAdmin checks the organiser cookie before any database read. */
export function adminStory(date: string): Promise<AdminResult<{ story: StoryData }>> {
  return asAdmin(async () => {
    const [people, rows] = await Promise.all([
      readAll((from, to) =>
        supabaseAdmin
          .from("participants")
          .select("id, name, club")
          .eq("approved", true)
          .eq("active", true)
          .order("id")
          .range(from, to),
      ),
      readAll((from, to) =>
        supabaseAdmin
          .from("activities")
          .select("participant_id, activity_date, steps, cardio_minutes, lifting_reps")
          .lte("activity_date", date)
          .order("id")
          .range(from, to),
      ),
    ]);
    const athletes: Athlete[] = people.map((row) => ({
      id: row.id,
      name: row.name,
      club: row.club === "LEI" ? "LEI" : "MCR",
    }));
    const results: StoryResult[] = rows.map((row) => ({
      athleteId: row.participant_id,
      date: row.activity_date,
      steps: row.steps,
      cardio: row.cardio_minutes,
      lifts: row.lifting_reps,
    }));
    return { ok: true, story: buildStoryData(date, athletes, results) };
  });
}
