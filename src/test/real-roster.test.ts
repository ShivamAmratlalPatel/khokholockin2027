import { describe, expect, it } from "vitest";
import { CATEGORY_LEADERS, DAILY_ACTIVITY, SAMPLE_ACTIVITIES, TOP_FIVE } from "@/lib/placeholder-data";

describe("public challenge baseline", () => {
  it("does not carry demonstration results or champions over to the real roster", () => {
    expect(SAMPLE_ACTIVITIES).toEqual([]);
    expect(TOP_FIVE).toEqual([]);
    expect(CATEGORY_LEADERS).toEqual([]);
    expect(DAILY_ACTIVITY.map(({ total, average, logged, trend }) => ({ total, average, logged, trend }))).toEqual(
      Array.from({ length: 3 }, () => ({ total: 0, average: 0, logged: 0, trend: [0, 0, 0, 0, 0, 0, 0] })),
    );
  });
});
