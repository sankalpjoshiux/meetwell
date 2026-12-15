import { describe, expect, it } from "vitest";
import {
  dayColumns,
  dayDelta,
  formatClock,
  formatTime,
  localHour,
  offsetMinutes,
  wallTimeAt,
  wallTimeToUtc,
} from "./time";

describe("offsets", () => {
  it("handles half-hour and quarter-hour zones", () => {
    const t = Date.UTC(2026, 0, 15, 12);
    expect(offsetMinutes(t, "Asia/Kolkata")).toBe(330);
    expect(offsetMinutes(t, "Asia/Kathmandu")).toBe(345);
  });
  it("follows DST", () => {
    expect(offsetMinutes(Date.UTC(2026, 0, 15), "America/New_York")).toBe(-300);
    expect(offsetMinutes(Date.UTC(2026, 6, 15), "America/New_York")).toBe(-240);
  });
});

describe("wallTimeToUtc", () => {
  it("round-trips ordinary times", () => {
    const ms = wallTimeToUtc(2026, 5, 10, 14, 30, "Europe/Paris");
    expect(wallTimeAt(ms, "Europe/Paris")).toMatchObject({ day: 10, hour: 14, minute: 30 });
  });
  it("lands midnight correctly in Sydney", () => {
    const ms = wallTimeToUtc(2026, 0, 1, 0, 0, "Australia/Sydney");
    expect(new Date(ms).toISOString()).toBe("2025-12-31T13:00:00.000Z");
  });
});

describe("dayColumns", () => {
  it("has 24 columns on a normal day", () => {
    expect(dayColumns({ year: 2026, month: 5, day: 10 }, "America/New_York")).toHaveLength(24);
  });
  it("has 23 columns on spring-forward day", () => {
    expect(dayColumns({ year: 2026, month: 2, day: 8 }, "America/New_York")).toHaveLength(23);
  });
  it("has 25 columns on fall-back day", () => {
    expect(dayColumns({ year: 2026, month: 10, day: 1 }, "America/New_York")).toHaveLength(25);
  });
  it("never repeats or skips a real hour", () => {
    const cols = dayColumns({ year: 2026, month: 10, day: 1 }, "America/New_York");
    cols.slice(1).forEach((c, i) => expect(c - cols[i]).toBe(3_600_000));
  });
});

describe("formatting", () => {
  it("formats 12h and 24h", () => {
    expect(formatClock(0, 0, false)).toBe("12am");
    expect(formatClock(12, 30, false)).toBe("12:30pm");
    expect(formatClock(17, 5, true)).toBe("17:05");
  });
  it("shows India's half hour", () => {
    const t = Date.UTC(2026, 0, 15, 12, 0);
    expect(formatTime(t, "Asia/Kolkata", false)).toBe("5:30pm");
    expect(localHour(t, "Asia/Kolkata")).toBe(17.5);
  });
});

describe("dayDelta", () => {
  it("reports next-day for Sydney when the benchmark is Los Angeles", () => {
    const t = Date.UTC(2026, 0, 15, 20); // 12pm LA, 7am next day Sydney
    expect(dayDelta(t, "Australia/Sydney", { year: 2026, month: 0, day: 15 })).toBe(1);
  });
});
