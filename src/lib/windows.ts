// Comfort scoring and window search. Pure functions over local hours, so they are easy to test.

export type PeriodKey = "day" | "edge" | "night";

export interface Period {
  key: PeriodKey;
  label: string;
  comfort: number;
}

export const PERIODS: Record<PeriodKey, Period> = {
  day: { key: "day", label: "Daytime", comfort: 2 },
  edge: { key: "edge", label: "Early or late", comfort: 1 },
  night: { key: "night", label: "Night", comfort: -3 },
};

/** Day 9-18, early/late 6-9 and 18-21, night otherwise. `hour` may be fractional. */
export function periodOf(hour: number): Period {
  if (hour >= 9 && hour < 18) return PERIODS.day;
  if ((hour >= 6 && hour < 9) || (hour >= 18 && hour < 21)) return PERIODS.edge;
  return PERIODS.night;
}

export interface Run {
  start: number;
  end: number; // inclusive column
}

export function groupRuns(flags: boolean[]): Run[] {
  const runs: Run[] = [];
  let start = -1;
  flags.forEach((ok, i) => {
    if (ok && start < 0) start = i;
    if (start >= 0 && (!ok || i === flags.length - 1)) {
      runs.push({ start, end: ok ? i : i - 1 });
      start = -1;
    }
  });
  return runs;
}

/** `hours[person][column]` is that person's local hour in that column. */
export type HourGrid = number[][];

export const inRange = (h: number, from: number, to: number) => h >= from && h < to;

/** Columns where every person is inside their own awake range. */
export function freeColumns(hours: HourGrid, from: number, to: number): boolean[] {
  if (hours.length === 0) return [];
  const cols = hours[0].length;
  return Array.from({ length: cols }, (_, c) => hours.every((row) => inRange(row[c], from, to)));
}

export interface ScoredWindow extends Run {
  score: number; // average comfort per person, higher is better
}

/**
 * Best meeting windows: stretches where everyone is awake, cut into slots of up to `size`
 * hours. Ranked by comfort (daytime first), then earliest. Slots never overlap.
 */
export function recommend(hours: HourGrid, from: number, to: number, opts: { limit?: number; size?: number } = {}): ScoredWindow[] {
  const { limit = 3, size = 3 } = opts;
  if (hours.length === 0) return [];
  const cols = hours[0].length;
  const colScore = Array.from({ length: cols }, (_, c) =>
    hours.reduce((sum, row) => sum + periodOf(row[c]).comfort, 0) / hours.length,
  );

  const candidates: ScoredWindow[] = [];
  for (const run of groupRuns(freeColumns(hours, from, to))) {
    const len = run.end - run.start + 1;
    const w = Math.min(size, len);
    for (let s = run.start; s + w - 1 <= run.end; s++) {
      let total = 0;
      for (let i = s; i < s + w; i++) total += colScore[i];
      candidates.push({ start: s, end: s + w - 1, score: total / w });
    }
  }
  candidates.sort((a, b) => b.score - a.score || b.end - b.start - (a.end - a.start) || a.start - b.start);

  const taken: ScoredWindow[] = [];
  for (const c of candidates) {
    if (taken.length >= limit) break;
    if (taken.every((t) => c.end < t.start || c.start > t.end)) taken.push(c);
  }
  return taken;
}
