import { describe, expect, it, vi } from "vitest";

const PUBLIC_BASE = "https://example.supabase.co";

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    storage: {
      from: (bucket: string) => ({
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `${PUBLIC_BASE}/storage/v1/object/public/${bucket}/${path}` },
        }),
      }),
    },
  },
}));

describe("public evidence photo links", () => {
  it("builds a public link for every saved photo and null where there is none", async () => {
    const { publicEvidenceUrls } = await import("@/lib/evidence.server");

    const [first, second] = publicEvidenceUrls([
      {
        steps_evidence_path: "p1/2027-01-05/steps-abc.jpg",
        cardio_evidence_path: null,
        lifts_evidence_path: "p1/2027-01-05/lifts-def.png",
      },
      { steps_evidence_path: null, cardio_evidence_path: null, lifts_evidence_path: null },
    ]);

    expect(first).toEqual({
      steps: `${PUBLIC_BASE}/storage/v1/object/public/activity-evidence/p1/2027-01-05/steps-abc.jpg`,
      cardio: null,
      lifts: `${PUBLIC_BASE}/storage/v1/object/public/activity-evidence/p1/2027-01-05/lifts-def.png`,
    });
    expect(second).toEqual({ steps: null, cardio: null, lifts: null });
  });
});
