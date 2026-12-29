import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIGNED_OUT } from "@/lib/activity-log";

vi.mock("@tanstack/react-start/server", () => ({
  useSession: async () => ({ data: {}, clear: async () => {}, update: async () => {} }),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: new Proxy(
    {},
    {
      get() {
        throw new Error("Storage or database was reached without a participant session.");
      },
    },
  ),
}));

describe("evidence upload access", () => {
  beforeEach(() => {
    process.env["SESSION_SECRET"] = "x".repeat(40);
  });

  it("refuses a signed-out upload before touching storage or the database", async () => {
    const { saveEntry } = await import("@/lib/activity-log.server");
    const result = await saveEntry(
      { date: "2027-01-12", steps: 1000, cardio: 20, lifts: 30 },
      { files: { steps: new File(["proof"], "steps.png", { type: "image/png" }) }, remove: {} },
    );
    expect(result).toEqual({ ok: false, error: SIGNED_OUT });
  });
});
