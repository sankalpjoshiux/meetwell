import { dayDelta, formatTime, HOUR_MS, type CalendarDay } from "./time";

export interface Row {
  id: string;
  name: string;
  tz: string;
}

export interface Span {
  startMs: number;
  endMs: number; // exclusive
}

export function spanFor(cols: number[], start: number, end: number): Span {
  return { startMs: cols[start], endMs: cols[end] + HOUR_MS };
}

/** "5:30pm – 6:30pm" plus a day hint when the person's date differs from the benchmark day. */
export function personRange(span: Span, tz: string, is24h: boolean, ref: CalendarDay): { text: string; hint: string } {
  const text = `${formatTime(span.startMs, tz, is24h)} – ${formatTime(span.endMs, tz, is24h)}`;
  const d = dayDelta(span.startMs, tz, ref);
  const hint = d === 0 ? "" : d > 0 ? (d === 1 ? "next day" : `+${d} days`) : d === -1 ? "previous day" : `${d} days`;
  return { text, hint };
}

/** Plain text for pasting into a chat. */
export function summaryText(rows: Row[], span: Span, is24h: boolean, ref: CalendarDay, dateLabel: string): string {
  const lines = rows.map((r) => {
    const { text, hint } = personRange(span, r.tz, is24h, ref);
    return `${r.name}: ${text}${hint ? ` (${hint})` : ""}`;
  });
  return `${dateLabel}\n${lines.join("\n")}`;
}
