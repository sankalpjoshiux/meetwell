// All timezone math goes through Intl. No hand-rolled UTC offsets, so DST is always right.

export const HOUR_MS = 3_600_000;
export const MINUTE_MS = 60_000;

export interface WallTime {
  year: number;
  month: number; // 0-11
  day: number;
  hour: number;
  minute: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    });
    formatters.set(tz, f);
  }
  return f;
}

export function isValidTz(tz: string): boolean {
  try {
    partsFormatter(tz);
    return true;
  } catch {
    return false;
  }
}

export function browserTz(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/** Wall-clock time in `tz` at the UTC instant `ms`. */
export function wallTimeAt(ms: number, tz: string): WallTime {
  const out: Record<string, number> = {};
  for (const p of partsFormatter(tz).formatToParts(ms)) {
    if (p.type !== "literal") out[p.type] = parseInt(p.value, 10);
  }
  return {
    year: out.year,
    month: out.month - 1,
    day: out.day,
    hour: out.hour % 24,
    minute: out.minute,
  };
}

/** Offset of `tz` from UTC, in minutes, at instant `ms`. */
export function offsetMinutes(ms: number, tz: string): number {
  const w = wallTimeAt(ms, tz);
  const asUtc = Date.UTC(w.year, w.month, w.day, w.hour, w.minute);
  const floored = Math.floor(ms / MINUTE_MS) * MINUTE_MS;
  return Math.round((asUtc - floored) / MINUTE_MS);
}

/** UTC instant for a wall-clock time in `tz`. Resolves DST edges with a second pass. */
export function wallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  tz: string,
): number {
  const naive = Date.UTC(year, month, day, hour, minute);
  const first = naive - offsetMinutes(naive, tz) * MINUTE_MS;
  const second = naive - offsetMinutes(first, tz) * MINUTE_MS;
  return second;
}

export interface CalendarDay {
  year: number;
  month: number;
  day: number;
}

/** The calendar day in `tz` right now, shifted by `dayOffset` days. */
export function calendarDay(nowMs: number, tz: string, dayOffset: number): CalendarDay {
  const w = wallTimeAt(nowMs, tz);
  const d = new Date(Date.UTC(w.year, w.month, w.day + dayOffset));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}

/**
 * Hourly column start instants for one calendar day in `tz`.
 * A DST day returns 23 or 25 columns, so every column is a real hour.
 */
export function dayColumns(d: CalendarDay, tz: string): number[] {
  const start = wallTimeToUtc(d.year, d.month, d.day, 0, 0, tz);
  const end = wallTimeToUtc(d.year, d.month, d.day + 1, 0, 0, tz);
  const count = Math.max(1, Math.round((end - start) / HOUR_MS));
  return Array.from({ length: count }, (_, i) => start + i * HOUR_MS);
}

/** Local time of day as a fraction of hours (17.5 = 5:30pm). */
export function localHour(ms: number, tz: string): number {
  const w = wallTimeAt(ms, tz);
  return w.hour + w.minute / 60;
}

/** "5pm", "5:30pm" or "17:30". */
export function formatTime(ms: number, tz: string, is24h: boolean): string {
  const { hour, minute } = wallTimeAt(ms, tz);
  return formatClock(hour, minute, is24h);
}

export function formatClock(hour: number, minute: number, is24h: boolean): string {
  const h = ((hour % 24) + 24) % 24;
  if (is24h) return `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = minute === 0 ? "" : `:${String(minute).padStart(2, "0")}`;
  return `${h12}${mm}${h < 12 ? "am" : "pm"}`;
}

/** Whole days between the calendar day of `ms` in `tz` and `ref`. */
export function dayDelta(ms: number, tz: string, ref: CalendarDay): number {
  const w = wallTimeAt(ms, tz);
  const a = Date.UTC(w.year, w.month, w.day);
  const b = Date.UTC(ref.year, ref.month, ref.day);
  return Math.round((a - b) / 86_400_000);
}

export function formatDayLabel(d: CalendarDay, dayOffset: number): string {
  const date = new Date(Date.UTC(d.year, d.month, d.day));
  const short = date.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  if (dayOffset === 0) return `Today · ${short}`;
  if (dayOffset === 1) return `Tomorrow · ${short}`;
  if (dayOffset === -1) return `Yesterday · ${short}`;
  const weekday = date.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long" });
  return `${weekday} · ${short}`;
}

/** Short label for inside a grid cell: "3a", "1:30p" or "03". */
export function formatCompact(hour: number, minute: number, is24h: boolean): string {
  const h = ((hour % 24) + 24) % 24;
  if (is24h) return minute === 0 ? String(h).padStart(2, "0") : `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${minute === 0 ? "" : ":" + String(minute).padStart(2, "0")}${h < 12 ? "a" : "p"}`;
}
