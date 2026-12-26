import { beforeEach, describe, expect, it, vi } from "vitest";
import { NOT_ADMIN, correctResultSchema, summariseStats } from "@/lib/admin";
import { toCsv } from "@/lib/admin-export";

const touched = vi.hoisted(() => ({ database: 0, session: {} as Record<string, unknown> }));

vi.mock("@tanstack/react-start/server", () => ({
  useSession: async () => ({ data: touched.session, clear: async () => {}, update: async () => {} }),
  getRequestHeader: () => undefined,
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: new Proxy(
    {},
    {
      get() {
        touched.database += 1;
        throw new Error("The database was reached without an administrator.");
      },
    },
  ),
}));

describe("administrator actions are checked on the server", () => {
  beforeEach(() => {
    process.env["SESSION_SECRET"] = "x".repeat(40);
    touched.database = 0;
    touched.session = {};
  });

  it("refuses every action without an administrator session, before touching the database", async () => {
    const modules = await Promise.all([
      import("@/lib/admin.server"),
      import("@/lib/admin-results.server"),
      import("@/lib/admin-announcements.server"),
      import("@/lib/admin-story.server"),
      import("@/lib/admin-weekly.server"),
    ]);
    const actions = modules.flatMap((module) => Object.entries(module));
    expect(actions.length).toBeGreaterThanOrEqual(16);
    for (const [name, action] of actions) {
      const result = await (action as (...args: unknown[]) => Promise<unknown>)();
      expect(result, name).toEqual({ ok: false, error: NOT_ADMIN });
    }
    expect(touched.database).toBe(0);
  });

  it("does not accept a participant session as an administrator", async () => {
    touched.session = { participantId: "5b0b8d0e-6d0a-4c56-9d55-0d6e6a0f0a11", version: 1 };
    const { adminDeleteResult } = await import("@/lib/admin-results.server");
    expect(await adminDeleteResult("5b0b8d0e-6d0a-4c56-9d55-0d6e6a0f0a11")).toEqual({ ok: false, error: NOT_ADMIN });
    expect(touched.database).toBe(0);
  });
});

describe("corrections and figures", () => {
  it("holds corrected results to the same daily limits as participants", () => {
    const id = "5b0b8d0e-6d0a-4c56-9d55-0d6e6a0f0a11";
    expect(correctResultSchema.safeParse({ resultId: id, steps: 9000, cardio: 30, lifts: 0 }).success).toBe(true);
    expect(correctResultSchema.safeParse({ resultId: id, steps: 100_001, cardio: 30, lifts: 0 }).success).toBe(false);
    expect(correctResultSchema.safeParse({ resultId: id, steps: 9000, cardio: -1, lifts: 0 }).success).toBe(false);
    expect(correctResultSchema.safeParse({ resultId: id, steps: 9000, cardio: 30, lifts: 1.5 }).success).toBe(false);
  });

  it("adds the days up into month totals, averages and the busiest day", () => {
    const summary = summariseStats([
      { date: "2027-01-01", submissions: 2, steps: 20_000, cardio: 60, lifts: 100 },
      { date: "2027-01-02", submissions: 3, steps: 10_000, cardio: 40, lifts: 0 },
    ]);
    expect(summary).toMatchObject({ submissions: 5, steps: 30_000, cardio: 100, lifts: 100, daysWithResults: 2 });
    expect(summary.average).toEqual({ steps: 6000, cardio: 20, lifts: 20 });
    expect(summary.busiest?.date).toBe("2027-01-02");
  });

  it("writes export files Excel opens cleanly, with formulas kept as text", () => {
    const csv = toCsv([
      ["Name", "Steps"],
      ['O"Neil, Sam', 12_000],
      ["=SUM(A1)", 5],
    ]);
    expect(csv).toBe('\uFEFFName,Steps\r\n"O""Neil, Sam",12000\r\n\'=SUM(A1),5\r\n');
  });
});
