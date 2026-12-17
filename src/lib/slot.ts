import { localHour, MINUTE_MS, wallTimeAt, wallTimeToUtc, type CalendarDay } from "./time";
import { inRange } from "./windows";

export const STEP = 15 * MINUTE_MS;
export const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480];

export function snap(ms: number): number {
  return Math.round(ms / STEP) * STEP;
}

/** Turns a drag from one point to another into a slot of at least 15 minutes, kept inside [min, max]. */
export function slotFromDrag(anchor: number, head: number, min: number, max: number, click = 60 * MINUTE_MS): { startMs: number; endMs: number } {
  let a = Math.min(Math.max(snap(anchor), min), max);
  const h = Math.min(Math.max(snap(head), min), max);
  if (Math.abs(h - a) < STEP) {
    // A click or a tiny drag: use the default length, and stay inside the day.
    const end = Math.min(a + click, max);
    a = Math.max(min, end - click);
    return { startMs: a, endMs: Math.min(a + click, max) };
  }
  return { startMs: Math.min(a, h), endMs: Math.max(a, h) };
}

/** Value for an <input type="time"> in a timezone: "17:30". */
export function toTimeInput(ms: number, tz: string): string {
  const w = wallTimeAt(ms, tz);
  return `${String(w.hour).padStart(2, "0")}:${String(w.minute).padStart(2, "0")}`;
}

/** The instant for "HH:MM" on a calendar day in a timezone. Returns null for bad input. */
export function fromTimeInput(day: CalendarDay, tz: string, value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return wallTimeToUtc(day.year, day.month, day.day, h, min, tz);
}

/** Ids of the people who are outside their awake hours at any point in the slot. */
export function outsideRows(startMs: number, endMs: number, tzs: string[], from: number, to: number): boolean[] {
  return tzs.map((tz) => {
    for (let t = startMs; t < endMs; t += STEP) if (!inRange(localHour(t, tz), from, to)) return true;
    return false;
  });
}

/** Moves a slot to the same wall-clock time on another day in `tz`. */
export function shiftToDay(startMs: number, endMs: number, tz: string, day: CalendarDay): { startMs: number; endMs: number } {
  const w = wallTimeAt(startMs, tz);
  const s = wallTimeToUtc(day.year, day.month, day.day, w.hour, w.minute, tz);
  return { startMs: s, endMs: s + (endMs - startMs) };
}

