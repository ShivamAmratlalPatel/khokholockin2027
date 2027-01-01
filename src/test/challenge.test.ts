import { describe, expect, it } from "vitest";
import { getCountdown, POINTS_SCALE, pointsFor } from "@/lib/challenge";

describe("challenge window", () => {
  it("counts down to 1 January 2027 before the start", () => {
    const c = getCountdown(Date.UTC(2026, 11, 26, 15, 30, 0));
    expect(c.phase).toBe("upcoming");
    expect([c.days, c.hours, c.minutes, c.seconds]).toEqual([5, 8, 30, 0]);
    expect(c.day).toBeNull();
  });

  it("is live from 1 January and counts down to the end of 31 January", () => {
    expect(getCountdown(Date.UTC(2027, 0, 1, 0, 0, 0))).toMatchObject({ phase: "live", day: 1, days: 31 });
    expect(getCountdown(Date.UTC(2027, 0, 31, 23, 59, 59))).toMatchObject({
      phase: "live",
      day: 31,
      days: 0,
      seconds: 1,
    });
  });

  it("is finished from 1 February", () => {
    expect(getCountdown(Date.UTC(2027, 1, 1, 0, 0, 0))).toMatchObject({ phase: "finished", days: 0 });
  });

  it("makes steps and cardio worth double weightlifting at every place", () => {
    expect([1, 2, 10, 11].map((rank) => pointsFor("lifts", rank))).toEqual([25, 18, 1, 0]);
    expect([1, 2, 10, 11].map((rank) => pointsFor("steps", rank))).toEqual([50, 36, 2, 0]);
    expect([1, 2, 10, 11].map((rank) => pointsFor("cardio", rank))).toEqual([50, 36, 2, 0]);
  });

  it("awards the top ten 25-18-15-12-10-8-6-4-2-1", () => {
    expect([...POINTS_SCALE]).toEqual([25, 18, 15, 12, 10, 8, 6, 4, 2, 1]);
  });
});
