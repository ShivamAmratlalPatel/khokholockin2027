import { describe, expect, it } from "vitest";
import type { Athlete } from "@/lib/leaderboards";
import type { StoryResult } from "@/lib/story";
import { buildWeeklyPostData, getWeeklyQueryEnd, WEEKLY_POST_LEADERBOARD_SIZE } from "@/lib/weekly";

const athletes: Athlete[] = [
  { id: "a", name: "Asha", club: "MCR" },
  { id: "b", name: "Bharat", club: "LEI" },
  { id: "c", name: "Chloe", club: "MCR" },
];
const result = (
  athleteId: string,
  date: string,
  steps: number,
  cardio = 0,
  lifts = 0,
): StoryResult => ({ athleteId, date, steps, cardio, lifts });

describe("weekly Instagram post figures", () => {
  it("uses only the selected week for totals and combines each person's daily activity", () => {
    const weekly = buildWeeklyPostData("2027-01-12", athletes, [
      result("a", "2027-01-10", 5000, 10, 10),
      result("a", "2027-01-11", 10000, 30, 50),
      result("a", "2027-01-12", 11000, 30, 0),
      result("b", "2027-01-11", 9000, 60, 0),
      result("b", "2027-01-12", 14000, 0, 0),
      result("c", "2027-01-18", 30000, 90, 100),
    ]);
    expect(weekly.start).toBe("2027-01-11");
    expect(weekly.end).toBe("2027-01-17");
    expect(weekly.summary).toEqual({ submissions: 4, steps: 44000, cardio: 120, lifts: 50 });
    expect(weekly.leaders["steps"]).toEqual({ names: ["Bharat"], value: 23000 });
    expect(weekly.leaders["cardio"]).toEqual({ names: ["Asha", "Bharat"], value: 60 });
    expect(weekly.leaders["lifts"]).toEqual({ names: ["Asha"], value: 50 });
    expect(weekly.leaderboard.some((row) => row.name === "Chloe")).toBe(false);
  });

  it("keeps cumulative standings out of future days and retains earlier results", () => {
    const weekly = buildWeeklyPostData("2027-01-12", athletes, [
      result("a", "2027-01-11", 10000),
      result("b", "2027-01-11", 9000),
      result("b", "2027-01-12", 14000),
      result("a", "2027-01-12", 11000),
      result("c", "2027-01-18", 30000),
    ]);
    expect(weekly.leaderboard.map((row) => [row.name, row.points])).toEqual([
      ["Asha", 43],
      ["Bharat", 43],
    ]);
  });

  it("clips partial challenge weeks and caps the overall places", () => {
    expect(buildWeeklyPostData("2027-01-01", athletes, [])).toMatchObject({
      start: "2027-01-01",
      end: "2027-01-03",
      rangeLabel: "1 Jan – 3 Jan 2027",
      leaderboard: [],
    });
    expect(getWeeklyQueryEnd("2027-01-31")).toBe("2027-01-31");
    const many = Array.from({ length: 8 }, (_, index) => ({
      id: String(index),
      name: `Person ${index}`,
      club: "MCR" as const,
    }));
    const weekly = buildWeeklyPostData(
      "2027-01-25",
      many,
      many.map((person, index) => result(person.id, "2027-01-25", 1000 + index)),
    );
    expect(weekly.start).toBe("2027-01-25");
    expect(weekly.end).toBe("2027-01-31");
    expect(weekly.leaderboard).toHaveLength(WEEKLY_POST_LEADERBOARD_SIZE);
  });
});
