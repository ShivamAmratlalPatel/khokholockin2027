import { describe, expect, it } from "vitest";
import type { Athlete } from "@/lib/leaderboards";
import { buildStoryData, STORY_LEADERBOARD_SIZE, type StoryResult } from "@/lib/story";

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

describe("Instagram story figures", () => {
  it("adds up only the chosen day's summary and shares daily wins", () => {
    const story = buildStoryData("2027-01-12", athletes, [
      result("a", "2027-01-11", 5000),
      result("a", "2027-01-12", 12000, 40, 100),
      result("b", "2027-01-12", 12000, 30, 80),
      result("c", "2027-01-12", 8000, 20, 60),
    ]);
    expect(story.summary).toEqual({ submissions: 3, steps: 32000, cardio: 90, lifts: 240 });
    expect(story.leaders["steps"]).toEqual({ names: ["Asha", "Bharat"], value: 12000 });
    expect(story.leaders["cardio"]).toEqual({ names: ["Asha"], value: 40 });
  });

  it("builds cumulative standings without leaking future results into an earlier story", () => {
    const story = buildStoryData("2027-01-12", athletes, [
      result("a", "2027-01-11", 10000),
      result("b", "2027-01-11", 9000),
      result("b", "2027-01-12", 14000),
      result("a", "2027-01-12", 11000),
      result("c", "2027-01-13", 30000),
    ]);
    expect(story.leaderboard.map((row) => [row.name, row.points])).toEqual([
      ["Asha", 86],
      ["Bharat", 86],
    ]);
    expect(story.leaderboard.some((row) => row.name === "Chloe")).toBe(false);
  });

  it("keeps an empty day usable and limits the image to the leading places", () => {
    expect(buildStoryData("2027-01-01", athletes, []).leaderboard).toEqual([]);
    const many = Array.from({ length: 12 }, (_, index) => ({
      id: String(index),
      name: `Person ${index}`,
      club: "MCR" as const,
    }));
    const story = buildStoryData(
      "2027-01-01",
      many,
      many.map((person, index) => result(person.id, "2027-01-01", 1000 + index)),
    );
    expect(story.leaderboard).toHaveLength(STORY_LEADERBOARD_SIZE);
  });
});
