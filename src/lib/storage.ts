import { isValidTz } from "./time";
import type { ThemeMode } from "./theme";

export interface Person {
  id: string;
  name: string;
  tz: string;
  city?: string; // the city the person picked, since many cities share a zone
}

export interface AppState {
  people: Person[];
  includeYou: boolean;
  benchmark: string | null; // null = follow the browser zone
  awakeFrom: number;
  awakeTo: number;
  theme: ThemeMode;
  is24h: boolean;
  groupName: string;
  organizer: string; // your name on shared meetings
}

const KEY = "meetwell:v2";

export function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `p${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_PEOPLE: Omit<Person, "id">[] = [
  { name: "Alex", tz: "America/New_York", city: "New York" },
  { name: "Emma", tz: "Europe/London", city: "London" },
  { name: "Priya", tz: "Asia/Kolkata", city: "Mumbai" },
  { name: "Sam", tz: "Asia/Dubai", city: "Dubai" },
];

export function defaultState(prefersDark: boolean): AppState {
  return {
    people: DEFAULT_PEOPLE.map((p) => ({ ...p, id: newId() })),
    includeYou: true,
    benchmark: null,
    awakeFrom: 8,
    awakeTo: 21,
    theme: prefersDark ? "dark" : "light",
    is24h: false,
    groupName: "Weekly sync",
    organizer: "",
  };
}

const clampHour = (n: unknown, fallback: number) =>
  typeof n === "number" && n >= 0 && n <= 24 ? Math.round(n) : fallback;

/** Accepts anything from localStorage and returns only what is safe to use. */
export function sanitize(raw: unknown, base: AppState): AppState {
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<AppState>;
  const people = Array.isArray(r.people)
    ? r.people
        .filter((p): p is Person => !!p && typeof p.name === "string" && typeof p.tz === "string" && isValidTz(p.tz))
        .map((p) => ({
          id: typeof p.id === "string" ? p.id : newId(),
          name: p.name.slice(0, 40),
          tz: p.tz,
          city: typeof p.city === "string" ? p.city.slice(0, 60) : undefined,
        }))
        .slice(0, 12)
    : base.people;
  const awakeFrom = clampHour(r.awakeFrom, base.awakeFrom);
  const awakeTo = clampHour(r.awakeTo, base.awakeTo);
  return {
    people,
    includeYou: typeof r.includeYou === "boolean" ? r.includeYou : base.includeYou,
    benchmark: typeof r.benchmark === "string" && isValidTz(r.benchmark) ? r.benchmark : null,
    awakeFrom: Math.min(awakeFrom, awakeTo - 1),
    awakeTo: Math.max(awakeTo, awakeFrom + 1),
    theme: r.theme === "dark" || r.theme === "light" ? r.theme : base.theme,
    is24h: typeof r.is24h === "boolean" ? r.is24h : base.is24h,
    groupName: typeof r.groupName === "string" && r.groupName.trim() ? r.groupName.trim().slice(0, 80) : base.groupName,
    organizer: typeof r.organizer === "string" ? r.organizer.trim().slice(0, 40) : base.organizer,
  };
}

export function loadState(prefersDark: boolean): AppState {
  const base = defaultState(prefersDark);
  let state = base;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) state = sanitize(JSON.parse(saved), base);
  } catch {
    /* private mode or bad JSON: use defaults */
  }
  const shared = readShareHash(location.hash);
  if (shared) {
    state = {
      ...state,
      people: shared.people,
      benchmark: shared.benchmark ?? state.benchmark,
      awakeFrom: shared.awake ? shared.awake[0] : state.awakeFrom,
      awakeTo: shared.awake ? shared.awake[1] : state.awakeTo,
      groupName: shared.name ?? state.groupName,
    };
  }
  return state;
}

export function saveState(s: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: ignore */
  }
}

// Planner links carry the whole setup:
//   #p=Emma~Europe/London~London,Alex~America/New_York&b=Asia/Tokyo&h=9-18&d=2026-12-16&n=Weekly%20sync
// Older links with two parts per person (Name~zone) still work.
export interface PlannerShare {
  people: Person[];
  benchmark: string | null;
  awake: [number, number] | null;
  date: { year: number; month: number; day: number } | null;
  name: string | null;
}

const enc = (v: string) => encodeURIComponent(v).replace(/~/g, "%7E");
const dec = (v: string) => {
  try {
    return decodeURIComponent(v.replace(/\+/g, " "));
  } catch {
    return "";
  }
};
const pretty = (v: string) => v.replace(/%2F/gi, "/");

export function buildShareHash(
  people: Person[],
  benchmark: string | null,
  extra: { awakeFrom?: number; awakeTo?: number; date?: { year: number; month: number; day: number }; name?: string } = {},
): string {
  const parts = [`p=${people.map((x) => [enc(x.name), x.tz, ...(x.city ? [enc(x.city)] : [])].join("~")).join(",")}`];
  if (benchmark) parts.push(`b=${pretty(encodeURIComponent(benchmark))}`);
  if (extra.awakeFrom !== undefined && extra.awakeTo !== undefined) parts.push(`h=${extra.awakeFrom}-${extra.awakeTo}`);
  if (extra.date) parts.push(`d=${extra.date.year}-${String(extra.date.month + 1).padStart(2, "0")}-${String(extra.date.day).padStart(2, "0")}`);
  if (extra.name) parts.push(`n=${encodeURIComponent(extra.name.slice(0, 80))}`);
  return "#" + parts.join("&");
}

export function readShareHash(hash: string): PlannerShare | null {
  if (!hash || hash.length < 3) return null;
  const raw: Record<string, string> = {};
  for (const kv of hash.replace(/^#/, "").split("&")) {
    const i = kv.indexOf("=");
    if (i > 0) raw[kv.slice(0, i)] = kv.slice(i + 1);
  }
  if (!raw.p) return null;
  const people: Person[] = [];
  for (const part of raw.p.split(",").slice(0, 12)) {
    const [rawName, tz, rawCity] = part.split("~");
    const name = dec(rawName ?? "").trim().slice(0, 40);
    const city = rawCity ? dec(rawCity).trim().slice(0, 60) : "";
    if (name && tz && isValidTz(tz)) people.push(city ? { id: newId(), name, tz, city } : { id: newId(), name, tz });
  }
  if (people.length === 0) return null;
  const b = raw.b ? dec(raw.b) : "";
  const h = raw.h?.match(/^(\d{1,2})-(\d{1,2})$/);
  const from = h ? Number(h[1]) : -1;
  const to = h ? Number(h[2]) : -1;
  const d = raw.d?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const n = raw.n ? dec(raw.n).trim().slice(0, 80) : "";
  return {
    people,
    benchmark: b && isValidTz(b) ? b : null,
    awake: h && from >= 0 && to <= 24 && from < to ? [from, to] : null,
    date: d && Number(d[2]) >= 1 && Number(d[2]) <= 12 ? { year: Number(d[1]), month: Number(d[2]) - 1, day: Number(d[3]) } : null,
    name: n || null,
  };
}
