import { describe, expect, it } from "vitest";
import { buildDashboard } from "@/lib/dashboard";
import type { ActivityEntry, Athlete } from "@/lib/leaderboards";

const athletes: Athlete[] = [
  { id: "a", name: "A", club: "MCR" },
  { id: "b", name: "B", club: "MCR" },
];
const steps = (athleteId: string, date: string, value: number): ActivityEntry => ({ athleteId, date, category: "steps", value });

describe("home page standings", () => {
  it("awards first place in every category to the only person who has logged", () => {
    const entries: ActivityEntry[] = [
      steps("a", "2027-01-01", 14_173),
      { athleteId: "a", date: "2027-01-01", category: "cardio", value: 108 },
      { athleteId: "a", date: "2027-01-01", category: "lifts", value: 10 },
    ];
    const result = buildDashboard(athletes, entries, "2027-01-01");
    expect(result.topFive).toEqual([{ id: "a", rank: 1, name: "A", club: "MCR", points: 125, move: 0, todayPoints: 125 }]);
    expect(result.loggedToday).toBe(1);
    expect(result.leaders.map((leader) => [leader.key, leader.name, leader.value, leader.runnerUp])).toEqual([
      ["steps", "A", 14_173, null],
      ["cardio", "A", 108, null],
      ["lifts", "A", 10, null],
    ]);
  });

  it("compares today with yesterday and ignores later days", () => {
    const entries = [
      steps("a", "2027-01-01", 200),
      steps("b", "2027-01-01", 100),
      steps("b", "2027-01-02", 450),
      steps("a", "2027-01-03", 9_000),
    ];
    const result = buildDashboard(athletes, entries, "2027-01-02");
    // B: 36 + 50 = 86. A: 50.
    expect(result.topFive.map((row) => [row.id, row.points, row.move, row.todayPoints])).toEqual([
      ["b", 86, 1, 50],
      ["a", 50, -1, 0],
    ]);
    expect(result.activity[0]).toMatchObject({ total: 450, average: 450, logged: 1, change: 50, trend: [0, 0, 0, 0, 0, 300, 450] });
  });
});
