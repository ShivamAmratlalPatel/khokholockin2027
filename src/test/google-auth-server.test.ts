import { beforeEach, describe, expect, it, vi } from "vitest";
import { completeGoogleAuth } from "@/lib/activity-log.server";

const state = vi.hoisted(() => ({
  session: {
    data: {} as Record<string, unknown>,
    update: vi.fn(async () => undefined),
    clear: vi.fn(async () => undefined),
  },
  auth: null as { participant_id: string } | null,
  person: null as { id: string; active: boolean; approved: boolean } | null,
  secret: null as { session_version: number } | null,
  inserts: [] as unknown[],
  fromCalls: 0,
}));

vi.mock("@tanstack/react-start/server", () => ({
  useSession: async () => state.session,
  getRequestHeader: () => undefined,
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      state.fromCalls += 1;
      const builder = {
        select: () => builder,
        eq: () => builder,
        maybeSingle: async () => {
          if (table === "participant_auth_accounts") return { data: state.auth, error: null };
          if (table === "participants") return { data: state.person, error: null };
          if (table === "participant_secrets") return { data: state.secret, error: null };
          return { data: null, error: null };
        },
        insert: async (value: unknown) => {
          state.inserts.push(value);
          return { error: null };
        },
      };
      return builder;
    },
  },
}));

const authUser = (provider: string) => ({
  id: "5b0b8d0e-6d0a-4c56-9d55-0d6e6a0f0a11",
  app_metadata: { provider },
  identities: [],
});

describe("server-side Google participant binding", () => {
  beforeEach(() => {
    state.session = {
      data: {},
      update: vi.fn(async () => undefined),
      clear: vi.fn(async () => undefined),
    };
    state.auth = null;
    state.person = null;
    state.secret = null;
    state.inserts = [];
    state.fromCalls = 0;
  });

  it("refuses a non-Google identity before reading participant data", async () => {
    expect(await completeGoogleAuth(authUser("email"))).toEqual({
      ok: false,
      error: "Please use Google to continue.",
    });
    expect(state.fromCalls).toBe(0);
  });

  it("does not register or sign in an unconnected Google account", async () => {
    expect(await completeGoogleAuth(authUser("google"))).toEqual({
      ok: false,
      error:
        "This Google account isn't connected yet. Sign in with your one-time passcode first, then connect Google.",
    });
    expect(state.inserts).toHaveLength(0);
    expect(state.session.update).not.toHaveBeenCalled();
  });

  it("creates the participant session only for a previously linked Google account", async () => {
    state.auth = { participant_id: "participant-1" };
    state.person = { id: "participant-1", active: true, approved: true };
    state.secret = { session_version: 7 };
    expect(await completeGoogleAuth(authUser("google"))).toEqual({ ok: true, status: "signed-in" });
    expect(state.session.update).toHaveBeenCalledWith({
      participantId: "participant-1",
      version: 7,
    });
  });
});
