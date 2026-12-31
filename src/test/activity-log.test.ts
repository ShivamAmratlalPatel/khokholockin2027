import { describe, expect, it } from "vitest";
import { canEditEntryDate, changePasscodeSchema, defaultLogDate, entryInputSchema, isFutureEntryDate, latestChallengeDate, parseEntrySubmission } from "@/lib/activity-log";

describe("challenge calendar bounds", () => {
  it("closes days that have not happened yet once the challenge is running", () => {
    expect(latestChallengeDate(new Date("2027-01-12T10:00:00Z"))).toBe("2027-01-12");
    expect(latestChallengeDate(new Date("2027-01-12T23:59:00Z"))).toBe("2027-01-12");
    expect(latestChallengeDate(new Date("2027-01-13T00:01:00Z"))).toBe("2027-01-13");
  });

  it("keeps the results calendar inside January before and after the challenge", () => {
    expect(latestChallengeDate(new Date("2026-12-26T12:00:00Z"))).toBe("2027-01-31");
    expect(latestChallengeDate(new Date("2027-02-03T12:00:00Z"))).toBe("2027-01-31");
  });

  it("opens the form on today, kept inside January", () => {
    expect(defaultLogDate(new Date("2026-12-26T12:00:00Z"))).toBe("2027-01-01");
    expect(defaultLogDate(new Date("2027-01-20T12:00:00Z"))).toBe("2027-01-20");
    expect(defaultLogDate(new Date("2027-02-03T12:00:00Z"))).toBe("2027-01-31");
  });
});

describe("participant editing window", () => {
  it("allows today and yesterday but locks older and future days", () => {
    const now = new Date("2027-01-12T10:00:00Z");
    expect(canEditEntryDate("2027-01-12", now)).toBe(true);
    expect(canEditEntryDate("2027-01-11", now)).toBe(true);
    expect(canEditEntryDate("2027-01-10", now)).toBe(false);
    expect(canEditEntryDate("2027-01-13", now)).toBe(false);
  });

  it("allows 31 January until the end of 1 February, then locks it", () => {
    expect(canEditEntryDate("2027-01-31", new Date("2027-02-01T23:59:59Z"))).toBe(true);
    expect(canEditEntryDate("2027-01-30", new Date("2027-02-01T12:00:00Z"))).toBe(false);
    expect(canEditEntryDate("2027-01-31", new Date("2027-02-02T00:00:00Z"))).toBe(false);
  });

  it("does not open participant logging or future calendar days before the challenge starts", () => {
    const now = new Date("2026-12-31T23:59:59Z");
    expect(isFutureEntryDate("2027-01-01", now)).toBe(true);
    expect(isFutureEntryDate("2027-01-31", now)).toBe(true);
    expect(canEditEntryDate("2027-01-01", now)).toBe(false);
    expect(canEditEntryDate("2027-01-31", now)).toBe(false);
  });

  it("marks only later days as future once logging is open", () => {
    const now = new Date("2027-01-12T10:00:00Z");
    expect(isFutureEntryDate("2027-01-12", now)).toBe(false);
    expect(isFutureEntryDate("2027-01-13", now)).toBe(true);
  });
});

describe("what the server accepts", () => {
  const entry = { date: "2027-01-12", steps: 12_000, cardio: 45, lifts: 300 };

  it("accepts a January day within the daily limits", () => {
    expect(entryInputSchema.safeParse(entry).success).toBe(true);
    expect(entryInputSchema.safeParse({ ...entry, steps: 0, cardio: 0, lifts: 0 }).success).toBe(true);
  });

  it("rejects other dates, decimals, negatives and values over the limits", () => {
    expect(entryInputSchema.safeParse({ ...entry, date: "2027-02-01" }).success).toBe(false);
    expect(entryInputSchema.safeParse({ ...entry, date: "2027-01-32" }).success).toBe(false);
    expect(entryInputSchema.safeParse({ ...entry, steps: 100_001 }).success).toBe(false);
    expect(entryInputSchema.safeParse({ ...entry, cardio: 721 }).success).toBe(false);
    expect(entryInputSchema.safeParse({ ...entry, lifts: -1 }).success).toBe(false);
    expect(entryInputSchema.safeParse({ ...entry, lifts: 1.5 }).success).toBe(false);
  });

  it("keeps selected evidence photos and removal instructions with the entry", () => {
    const form = new FormData();
    form.set("date", entry.date);
    form.set("steps", String(entry.steps));
    form.set("cardio", String(entry.cardio));
    form.set("lifts", String(entry.lifts));
    form.set("stepsEvidence", new File(["proof"], "steps.png", { type: "image/png" }));
    form.set("remove-cardio", "true");

    const parsed = parseEntrySubmission(form);
    expect(parsed.input).toEqual(entry);
    expect(parsed.evidence.files.steps?.name).toBe("steps.png");
    expect(parsed.evidence.remove.cardio).toBe(true);
    expect(parsed.evidence.files.lifts).toBeUndefined();
  });

  it("needs a new passcode of at least 8 characters", () => {
    expect(changePasscodeSchema.safeParse({ current: "x", next: "1234567" }).success).toBe(false);
    expect(changePasscodeSchema.safeParse({ current: "x", next: "12345678" }).success).toBe(true);
  });
});
