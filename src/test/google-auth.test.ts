import { describe, expect, it } from "vitest";
import { isGoogleUser } from "@/lib/google-auth";

const user = (app_metadata: Record<string, unknown>, identities: { provider: string }[] = []) => ({
  app_metadata,
  identities,
});

describe("Google identity verification", () => {
  it("accepts a Google identity reported by the verified auth user", () => {
    expect(isGoogleUser(user({ provider: "google" }))).toBe(true);
    expect(isGoogleUser(user({ providers: ["google", "email"] }))).toBe(true);
    expect(isGoogleUser(user({}, [{ provider: "google" }]))).toBe(true);
  });

  it("does not treat an email-only or unrelated auth account as Google", () => {
    expect(isGoogleUser(user({ provider: "email" }))).toBe(false);
    expect(isGoogleUser(user({ providers: ["apple"] }))).toBe(false);
    expect(isGoogleUser(user({}, [{ provider: "apple" }]))).toBe(false);
  });
});
