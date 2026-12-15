import { describe, expect, it } from "vitest";
import { freeColumns, groupRuns, periodOf, recommend } from "./windows";

describe("periodOf", () => {
  it("classifies the boundaries", () => {
    expect(periodOf(9).key).toBe("day");
    expect(periodOf(17.5).key).toBe("day");
    expect(periodOf(18).key).toBe("edge");
    expect(periodOf(6).key).toBe("edge");
    expect(periodOf(21).key).toBe("night");
    expect(periodOf(3).key).toBe("night");
  });
});

describe("groupRuns", () => {
  it("finds runs including one at the end", () => {
    expect(groupRuns([false, true, true, false, true])).toEqual([
      { start: 1, end: 2 },
      { start: 4, end: 4 },
    ]);
  });
  it("returns nothing for no flags", () => {
    expect(groupRuns([])).toEqual([]);
  });
});

describe("freeColumns", () => {
  it("needs every person inside the range", () => {
    expect(freeColumns([[8, 9, 21], [7, 9, 10]], 8, 21)).toEqual([false, true, false]);
  });
});

describe("recommend", () => {
  const col = (...hours: number[]) => hours;
  it("never includes a column where anyone is in the night", () => {
    // Two people, 24 columns, 9 hours apart.
    const a = Array.from({ length: 24 }, (_, h) => h);
    const b = a.map((h) => (h + 9) % 24);
    const wins = recommend([a, b]);
    for (const w of wins) {
      for (let c = w.start; c <= w.end; c++) {
        expect(periodOf(a[c]).key).not.toBe("night");
        expect(periodOf(b[c]).key).not.toBe("night");
      }
    }
  });
  it("returns nothing when someone is always asleep", () => {
    expect(recommend([col(2, 3, 4), col(12, 13, 14)])).toEqual([]);
  });
  it("ranks daytime above dusk", () => {
    const wins = recommend([col(19, 12, 13, 14, 22)]);
    expect(wins[0]).toMatchObject({ start: 1, end: 3 });
  });
});
