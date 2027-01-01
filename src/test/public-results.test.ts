import { afterEach, beforeEach, expect, it, vi } from "vitest";

const tables: Record<string, unknown[]> = {
  participants: [{ id: "a", name: "A", club: "MCR" }],
  activities: [
    { participant_id: "a", activity_date: "2027-01-01", steps: 14_173, cardio_minutes: 108, lifting_reps: 0 },
    { participant_id: "a", activity_date: "2027-01-30", steps: 500, cardio_minutes: 0, lifting_reps: 0 },
    { participant_id: "unapproved", activity_date: "2027-01-01", steps: 999, cardio_minutes: 0, lifting_reps: 0 },
  ],
};

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        range: async () => ({ data: tables[table] ?? [], error: null }),
      };
      return query;
    },
  },
}));

import { loadPublicResults } from "@/lib/achievements.server";

beforeEach(() => void vi.useFakeTimers({ now: new Date("2027-01-01T19:30:00Z") }));
afterEach(() => void vi.useRealTimers());

it("publishes saved results up to the current London day, for approved participants only", async () => {
  expect(await loadPublicResults()).toEqual({
    today: "2027-01-01",
    final: false,
    entries: [
      { athleteId: "a", date: "2027-01-01", category: "steps", value: 14_173 },
      { athleteId: "a", date: "2027-01-01", category: "cardio", value: 108 },
    ],
  });
});
