import { describe, expect, it } from "vitest";
import type { ActivityEntry, Athlete } from "@/lib/leaderboards";
import { applyDayEntry, buildProfile, parseEntryValue } from "@/lib/profiles";

const athletes: Athlete[] = [
  { id: "a", name: "A", club: "MCR" },
  { id: "b", name: "B", club: "LEI" },
];

const steps = (athleteId: string, day: number, value: number): ActivityEntry => ({
  athleteId,
  date: `2027-01-${String(day).padStart(2, "0")}`,
  category: "steps",
  value,
});

const entries = [steps("a", 1, 10_000), steps("a", 2, 10_000), steps("a", 3, 10_000), steps("b", 1, 12_000)];

describe("entry values", () => {
  it("accepts whole numbers up to the daily limit and treats blank as nothing logged", () => {
    expect(parseEntryValue("steps", "")).toEqual({ ok: true, value: 0 });
    expect(parseEntryValue("steps", "12,500")).toEqual({ ok: true, value: 12_500 });
    expect(parseEntryValue("cardio", "720")).toEqual({ ok: true, value: 720 });
  });

  it("rejects negatives, decimals and values over the limit", () => {
    expect(parseEntryValue("steps", "-5").ok).toBe(false);
    expect(parseEntryValue("lifts", "1.5").ok).toBe(false);
    expect(parseEntryValue("steps", "100001").ok).toBe(false);
    expect(parseEntryValue("cardio", "721").ok).toBe(false);
    expect(parseEntryValue("lifts", "5001").ok).toBe(false);
  });
});

describe("editing a day", () => {
  it("replaces that athlete's day only and drops zero values", () => {
    const next = applyDayEntry(entries, "a", "2027-01-02", { steps: 0, cardio: 45, lifts: 0 });
    expect(next.filter((entry) => entry.athleteId === "a" && entry.date === "2027-01-02")).toEqual([
      { athleteId: "a", date: "2027-01-02", category: "cardio", value: 45 },
    ]);
    expect(next.filter((entry) => entry.athleteId === "b")).toHaveLength(1);
    expect(entries).toHaveLength(4);
  });

  it("allows any January 2027 day and nothing outside it", () => {
    expect(() => applyDayEntry([], "a", "2027-01-31", { steps: 1, cardio: 0, lifts: 0 })).not.toThrow();
    expect(() => applyDayEntry([], "a", "2027-02-01", { steps: 1, cardio: 0, lifts: 0 })).toThrow();
    expect(() => applyDayEntry([], "a", "2026-12-31", { steps: 1, cardio: 0, lifts: 0 })).toThrow();
  });
});

describe("profile", () => {
  const profile = buildProfile({ athleteId: "a", athletes, entries, through: "2027-01-04" });

  it("adds up totals, points and streaks", () => {
    expect(profile?.totals.steps).toBe(30_000);
    expect(profile?.points).toBe(36 + 50 + 50);
    expect(profile?.days[2]?.cumulativePoints).toBe(136);
    expect(profile?.daysLogged).toBe(3);
    expect(profile?.daysElapsed).toBe(4);
    expect(profile?.bestStreak).toBe(3);
    expect(profile?.currentStreak).toBe(3);
  });

  it("reports leaderboard position and the gap to the athlete ahead", () => {
    expect(profile?.positions.all).toMatchObject({ rank: 1, of: 2, ahead: null });
    const other = buildProfile({ athleteId: "b", athletes, entries, through: "2027-01-04" });
    expect(other?.positions.all).toMatchObject({ rank: 2, ahead: { name: "A", gap: 86 } });
    expect(other?.positions.cardio).toBeNull();
  });

  it("awards badges automatically on the day they are reached", () => {
    const badge = (id: string) => profile?.badges.find((item) => item.id === id);
    expect(badge("first-log")).toMatchObject({ earned: true, earnedOn: "2027-01-01" });
    expect(badge("day-win")).toMatchObject({ earned: true, earnedOn: "2027-01-02" });
    expect(badge("streak-3")).toMatchObject({ earned: true, earnedOn: "2027-01-03" });
    expect(badge("streak-7")).toMatchObject({ earned: false, earnedOn: null, current: 3 });
  });

  it("returns nothing for an unknown athlete", () => {
    expect(buildProfile({ athleteId: "zzz", athletes, entries, through: "2027-01-12" })).toBeNull();
  });

  it("groups badges into first submission, streaks, daily, cumulative and champions", () => {
    const groups = new Set(profile?.badges.map((badge) => badge.group));
    expect([...groups].sort()).toEqual(["champion", "cumulative", "daily", "first", "streak"]);
  });

  it("awards daily milestones for a single day's total", () => {
    const one = buildProfile({
      athleteId: "a",
      athletes,
      entries: [
        steps("a", 1, 10_000),
        { athleteId: "a", date: "2027-01-01", category: "cardio", value: 60 },
        { athleteId: "a", date: "2027-01-01", category: "lifts", value: 499 },
      ],
      through: "2027-01-01",
    });
    const badge = (id: string) => one?.badges.find((item) => item.id === id);
    expect(badge("steps-10k-day")?.earned).toBe(true);
    expect(badge("steps-20k-day")?.earned).toBe(false);
    expect(badge("cardio-60-day")?.earned).toBe(true);
    expect(badge("lifts-500-day")?.earned).toBe(false);
    expect(badge("all-rounder")?.earned).toBe(true);
  });

  it("recalculates when a result is changed or removed", () => {
    const earned = (list: ActivityEntry[], id: string) =>
      buildProfile({ athleteId: "a", athletes, entries: list, through: "2027-01-04" })?.badges.find((item) => item.id === id)?.earned;
    expect(earned(entries, "streak-3")).toBe(true);
    const removed = applyDayEntry(entries, "a", "2027-01-02", { steps: 0, cardio: 0, lifts: 0 });
    expect(earned(removed, "streak-3")).toBe(false);
    expect(earned(entries, "steps-20k-day")).toBe(false);
    const raised = applyDayEntry(entries, "a", "2027-01-02", { steps: 20_000, cardio: 0, lifts: 0 });
    expect(earned(raised, "steps-20k-day")).toBe(true);
  });

  it("holds champion badges back until the challenge has ended", () => {
    const badge = (final: boolean, athleteId: string, id: string) =>
      buildProfile({ athleteId, athletes, entries, through: "2027-01-31", final })?.badges.find((item) => item.id === id);
    expect(badge(false, "a", "champion-overall")).toMatchObject({ earned: false, note: "Currently P1 · decided on 31 Jan" });
    expect(badge(true, "a", "champion-overall")).toMatchObject({ earned: true, earnedOn: "2027-01-31" });
    expect(badge(true, "a", "champion-steps")?.earned).toBe(true);
    expect(badge(true, "a", "champion-cardio")?.earned).toBe(false);
    expect(badge(true, "b", "champion-overall")).toMatchObject({ earned: false, note: "Finished P2" });
    expect(badge(true, "b", "podium-overall")?.earned).toBe(true);
  });

  it("gives the champion badge to everyone sharing first place", () => {
    const level = [steps("a", 1, 10_000), steps("b", 1, 10_000)];
    for (const athleteId of ["a", "b"]) {
      const top = buildProfile({ athleteId, athletes, entries: level, through: "2027-01-31", final: true });
      expect(top?.badges.find((item) => item.id === "champion-overall")?.earned).toBe(true);
    }
  });
});

describe("all profiles at once", () => {
  it("matches the single-athlete result for everyone", async () => {
    const { buildAllProfiles } = await import("@/lib/profiles");
    const all = buildAllProfiles({ athletes, entries, through: "2027-01-04" });
    expect(all).toHaveLength(2);
    for (const profile of all) {
      expect(profile).toEqual(buildProfile({ athleteId: profile.athlete.id, athletes, entries, through: "2027-01-04" }));
    }
  });
});
