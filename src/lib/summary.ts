import { dayDelta, formatTime, HOUR_MS, type CalendarDay } from "./time";

export interface Row {
  id: string;
  name: string;
  tz: string;
  city?: string;
}

export interface Span {
  startMs: number;
  endMs: number; // exclusive
}

export function spanFor(cols: number[], start: number, end: number): Span {
  return { startMs: cols[start], endMs: cols[end] + HOUR_MS };
}

/** "5:30 PM – 6:30 PM" plus a day hint when the person's date differs from `ref`. */
export function personRange(span: Span, tz: string, is24h: boolean, ref: CalendarDay): { text: string; hint: string } {
  const text = `${formatTime(span.startMs, tz, is24h)} – ${formatTime(span.endMs, tz, is24h)}`;
  const d = dayDelta(span.startMs, tz, ref);
  const hint = d === 0 ? "" : d > 0 ? (d === 1 ? "next day" : `+${d} days`) : d === -1 ? "previous day" : `${d} days`;
  return { text, hint };
}

/** "Sam", "Sam and Priya", "Sam, Priya +2". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]}, ${names[1]} +${names.length - 2}`;
}
