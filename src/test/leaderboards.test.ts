import { describe, expect, it } from "vitest";
import {
  buildLeaderboard,
  formatWeekRange,
  getDailyScores,
  getLondonDateKey,
  getMonday,
  isDateInPeriod,
  type ActivityEntry,
  type Athlete,
} from "@/lib/leaderboards";

const athletes: Athlete[] = [
  { id: "a", name: "A", club: "MCR" },
  { id: "b", name: "B", club: "LEI" },
  { id: "c", name: "C", club: "MCR" },
  { id: "d", name: "D", club: "LEI" },
];

const entry = (athleteId: string, value: number, date = "2027-01-12"): ActivityEntry => ({
  athleteId,
  date,
  category: "steps",
  value,
});

describe("daily F1 scoring", () => {
  it("shares higher points for ties and skips the next rank", () => {
    const scores = getDailyScores([
      entry("a", 100),
      entry("b", 90),
      entry("c", 90),
      entry("d", 80),
    ]);
    expect(scores.map((score) => [score.athleteId, score.rank, score.points])).toEqual([
      ["a", 1, 50],
      ["b", 2, 36],
      ["c", 2, 36],
      ["d", 4, 24],
    ]);
  });

  it("does not award points to a zero entry", () => {
    expect(getDailyScores([entry("a", 0)])).toEqual([]);
  });
});

describe("London calendar boundaries", () => {
  it("uses Monday–Sunday weeks, including the first challenge week", () => {
    expect(getMonday("2027-01-12")).toBe("2027-01-11");
    expect(getMonday("2027-01-01")).toBe("2026-12-28");
    expect(formatWeekRange("2026-12-28")).toBe("28 Dec 2026 – 3 Jan 2027");
  });

  it("includes only the selected Monday–Sunday week", () => {
    const selection = { date: "2027-01-12", week: "2027-01-11", month: "2027-01" };
    expect(isDateInPeriod("2027-01-11", "weekly", selection)).toBe(true);
    expect(isDateInPeriod("2027-01-17", "weekly", selection)).toBe(true);
    expect(isDateInPeriod("2027-01-10", "weekly", selection)).toBe(false);
    expect(isDateInPeriod("2027-01-18", "weekly", selection)).toBe(false);
  });

  it("uses Europe/London rather than the browser timezone", () => {
    expect(getLondonDateKey(new Date("2027-06-30T23:30:00Z"))).toBe("2027-07-01");
    expect(getLondonDateKey(new Date("2027-01-31T23:30:00Z"))).toBe("2027-01-31");
  });
});

describe("leaderboard aggregation", () => {
  it("adds daily points, activity totals and distinct logged days", () => {
    const entries = [
      entry("a", 100, "2027-01-11"),
      entry("b", 90, "2027-01-11"),
      entry("a", 70, "2027-01-12"),
      entry("b", 90, "2027-01-12"),
    ];
    const rows = buildLeaderboard({
      athletes: athletes.slice(0, 2),
      entries,
      view: "weekly",
      category: "steps",
      date: "2027-01-12",
      week: "2027-01-11",
      month: "2027-01",
    });
    expect(rows.map((row) => [row.athlete.id, row.points, row.totals.steps, row.daysLogged])).toEqual([
      ["b", 86, 180, 2],
      ["a", 86, 170, 2],
    ]);
    expect(rows[0]?.rank).toBe(1);
    expect(rows[1]?.rank).toBe(2);
  });
});
