import { describe, expect, it } from "vitest";
import { durationText } from "./browser";
import { fromTimeInput, outsideRows, shiftToDay, slotFromDrag, snap, toTimeInput } from "./slot";

const H = 3_600_000;
const day = { year: 2026, month: 8, day: 22 };

describe("slot", () => {
  it("snaps to 15 minutes", () => {
    expect(snap(7 * 60_000)).toBe(0);
    expect(snap(8 * 60_000)).toBe(15 * 60_000);
  });
  it("a click makes a one hour slot", () => {
    expect(slotFromDrag(10 * H, 10 * H, 0, 24 * H)).toEqual({ startMs: 10 * H, endMs: 11 * H });
  });
  it("a click near the end stays inside the day", () => {
    expect(slotFromDrag(23.75 * H, 23.75 * H, 0, 24 * H)).toEqual({ startMs: 23 * H, endMs: 24 * H });
  });
  it("drags both ways in 15 minute steps", () => {
    expect(slotFromDrag(10 * H, 11.5 * H, 0, 24 * H)).toEqual({ startMs: 10 * H, endMs: 11.5 * H });
    expect(slotFromDrag(11.5 * H, 10.25 * H, 0, 24 * H)).toEqual({ startMs: 10.25 * H, endMs: 11.5 * H });
  });
  it("round trips time inputs, including half hour zones", () => {
    const ms = fromTimeInput(day, "Asia/Kolkata", "17:30")!;
    expect(toTimeInput(ms, "Asia/Kolkata")).toBe("17:30");
    expect(fromTimeInput(day, "UTC", "25:00")).toBeNull();
  });
  it("flags people outside their hours by the minute", () => {
    const start = Date.UTC(2026, 8, 22, 20, 30);
    expect(outsideRows(start, start + 30 * 60_000, ["UTC"], 8, 21)).toEqual([false]);
    expect(outsideRows(start, start + 60 * 60_000, ["UTC"], 8, 21)).toEqual([true]);
  });
  it("keeps the wall time when the day changes", () => {
    const s = Date.UTC(2026, 8, 21, 15, 15);
    expect(shiftToDay(s, s + H, "UTC", day).startMs).toBe(Date.UTC(2026, 8, 22, 15, 15));
  });
  it("formats durations by the minute", () => {
    expect(durationText(15 * 60_000)).toBe("15 min");
    expect(durationText(H)).toBe("1 hour");
    expect(durationText(1.5 * H)).toBe("1 h 30 min");
    expect(durationText(2 * H)).toBe("2 hours");
  });
});
