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
  const day = Array.from({ length: 24 }, (_, h) => h);
  const shifted = (n: number) => day.map((h) => (h + n) % 24);

  it("only suggests columns where everyone is inside their awake range", () => {
    const rows = [day, shifted(9)];
    const wins = recommend(rows, 8, 21, { limit: 10 });
    expect(wins.length).toBeGreaterThan(0);
    for (const w of wins)
      for (let c = w.start; c <= w.end; c++) {
        expect(rows[0][c]).toBeGreaterThanOrEqual(8);
        expect(rows[0][c]).toBeLessThan(21);
        expect(rows[1][c]).toBeGreaterThanOrEqual(8);
        expect(rows[1][c]).toBeLessThan(21);
      }
  });
  it("returns nothing when someone is always asleep", () => {
    expect(recommend([[2, 3, 4], [12, 13, 14]], 8, 21)).toEqual([]);
  });
  it("prefers daytime over dusk", () => {
    expect(recommend([[19, 12, 13, 14, 22]], 8, 21)[0]).toMatchObject({ start: 1, end: 3 });
  });
  it("cuts long stretches into slots of at most three hours that never overlap", () => {
    const wins = recommend([day], 8, 21, { limit: 10 });
    wins.forEach((w) => expect(w.end - w.start + 1).toBeLessThanOrEqual(3));
    const sorted = [...wins].sort((a, b) => a.start - b.start);
    sorted.slice(1).forEach((w, i) => expect(w.start).toBeGreaterThan(sorted[i].end));
  });
  it("respects a business-hours range", () => {
    const wins = recommend([day], 9, 18, { limit: 10 });
    wins.forEach((w) => {
      expect(w.start).toBeGreaterThanOrEqual(9);
      expect(w.end).toBeLessThan(18);
    });
  });
});
