// Comfort scoring and window search. Pure functions over local hours, so they are easy to test.

export type PeriodKey = "day" | "edge" | "night";

export interface Period {
  key: PeriodKey;
  label: string;
  comfort: number;
}

export const PERIODS: Record<PeriodKey, Period> = {
  day: { key: "day", label: "Day", comfort: 2 },
  edge: { key: "edge", label: "Dawn / dusk", comfort: 1 },
  night: { key: "night", label: "Night", comfort: -3 },
};

/** Day 9-18, dawn/dusk 6-9 and 18-21, night otherwise. `hour` may be fractional. */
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

export function freeColumns(hours: HourGrid, from: number, to: number): boolean[] {
  if (hours.length === 0) return [];
  const cols = hours[0].length;
  return Array.from({ length: cols }, (_, c) =>
    hours.every((row) => row[c] >= from && row[c] < to),
  );
}

export interface ScoredWindow extends Run {
  score: number;
}

/**
 * Best windows where nobody is in the middle of the night.
 * Ranked by average comfort, then by length. Returns at most `limit`.
 */
export function recommend(hours: HourGrid, limit = 3): ScoredWindow[] {
  if (hours.length === 0) return [];
  const cols = hours[0].length;
  const colScore = Array.from({ length: cols }, (_, c) =>
    hours.reduce((sum, row) => sum + periodOf(row[c]).comfort, 0),
  );
  const ok = Array.from({ length: cols }, (_, c) =>
    hours.every((row) => periodOf(row[c]).comfort >= 0),
  );
  return groupRuns(ok)
    .map((run) => trimEdges(run, colScore))
    .map((run) => {
      let total = 0;
      for (let i = run.start; i <= run.end; i++) total += colScore[i];
      return { ...run, score: total / (run.end - run.start + 1) / hours.length };
    })
    .sort((a, b) => b.score - a.score || b.end - b.start - (a.end - a.start) || a.start - b.start)
    .slice(0, limit);
}

/** Drop leading and trailing columns that score below the run's average, so picks lean toward daytime. */
function trimEdges(run: Run, colScore: number[]): Run {
  let { start, end } = run;
  for (;;) {
    if (start >= end) break;
    let total = 0;
    for (let i = start; i <= end; i++) total += colScore[i];
    const avg = total / (end - start + 1);
    if (colScore[start] < avg) start++;
    else if (colScore[end] < avg) end--;
    else break;
  }
  return { start, end };
}
