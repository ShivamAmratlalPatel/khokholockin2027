import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ activitiesRead: false }));

vi.mock("@tanstack/react-start/server", () => ({
  useSession: async () => ({
    data: { participantId: "participant-1", version: 1 },
    clear: async () => undefined,
    update: async () => undefined,
  }),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table === "activities") state.activitiesRead = true;
      const builder = {
        select: () => builder,
        eq: () => builder,
        maybeSingle: async () => {
          if (table === "participants") {
            return {
              data: {
                id: "participant-1",
                name: "Participant",
                club: "MCR",
                active: true,
                approved: true,
              },
              error: null,
            };
          }
          if (table === "participant_secrets") {
            return {
              data: { passcode_hash: "not-used", must_change: false, session_version: 1 },
              error: null,
            };
          }
          return { data: null, error: null };
        },
      };
      return builder;
    },
  },
}));

describe("server-side participant editing deadline", () => {
  beforeEach(() => {
    process.env["SESSION_SECRET"] = "x".repeat(40);
    state.activitiesRead = false;
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-12T12:00:00Z"));
  });

  afterEach(() => vi.useRealTimers());

  it("rejects an older day before reading or changing its result", async () => {
    const { saveEntry } = await import("@/lib/activity-log.server");
    const result = await saveEntry({ date: "2027-01-10", steps: 1000, cardio: 20, lifts: 30 });
    expect(result).toEqual({
      ok: false,
      error:
        "This day is locked. Activity must be logged by the end of the following day to count.",
    });
    expect(state.activitiesRead).toBe(false);
  });
});
