import { describe, expect, it } from "vitest";
import { ATHLETE_COUNT, CATEGORY_LEADERS, DAILY_ACTIVITY, SAMPLE_ACTIVITIES, SAMPLE_ATHLETES, TOP_FIVE } from "@/lib/placeholder-data";

describe("real Manchester roster", () => {
  it("contains exactly the supplied participants, with Arjun only once", () => {
    const names = ["Arun", "Ankush", "Arjun", "Dillon", "Deep", "Dev Shah", "Dev Sharma", "Jahnavi", "Pashwa", "Rishaan", "Riyan", "Rohan", "Sankar", "Vishakh", "Vishnu", "Dheer", "Vraj", "Amshuman", "Urav", "Archit", "Shayan", "Dhrush", "Aaryan", "Aadi", "Rishi", "Shivam"];
    expect(SAMPLE_ATHLETES.map((athlete) => athlete.name)).toEqual(names);
    expect(ATHLETE_COUNT).toBe(26);
    expect(new Set(SAMPLE_ATHLETES.map((athlete) => athlete.id)).size).toBe(26);
    expect(SAMPLE_ATHLETES.every((athlete) => athlete.club === "MCR")).toBe(true);
  });

  it("does not carry demonstration results or champions over to the real roster", () => {
    expect(SAMPLE_ACTIVITIES).toEqual([]);
    expect(TOP_FIVE).toEqual([]);
    expect(CATEGORY_LEADERS).toEqual([]);
    expect(DAILY_ACTIVITY.map(({ total, average, logged, trend }) => ({ total, average, logged, trend }))).toEqual(
      Array.from({ length: 3 }, () => ({ total: 0, average: 0, logged: 0, trend: [0, 0, 0, 0, 0, 0, 0] })),
    );
  });
});