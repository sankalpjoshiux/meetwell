import { dayOf, type CalendarDay } from "./time";

/** Calendar day of an instant in a zone. Kept apart so meeting.ts and summary.ts do not import each other. */
export function calendarDayOf(ms: number, tz: string): CalendarDay {
  return dayOf(ms, tz);
}
