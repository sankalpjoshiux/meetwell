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
  if (shared) state = { ...state, people: shared.people, benchmark: shared.benchmark ?? state.benchmark };
  return state;
}

export function saveState(s: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: ignore */
  }
}

// Share links look like  #p=Emma~Europe/London,Alex~America/Los_Angeles&b=Asia/Tokyo
export function buildShareHash(people: Person[], benchmark: string | null): string {
  const p = people.map((x) => `${encodeURIComponent(x.name)}~${x.tz}`).join(",");
  const params = new URLSearchParams();
  params.set("p", p);
  if (benchmark) params.set("b", benchmark);
  return "#" + params.toString().replace(/%2F/gi, "/").replace(/%2C/gi, ",");
}

export function readShareHash(hash: string): { people: Person[]; benchmark: string | null } | null {
  if (!hash || hash.length < 3) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const p = params.get("p");
  if (!p) return null;
  const people: Person[] = [];
  for (const part of p.split(",").slice(0, 12)) {
    const i = part.lastIndexOf("~");
    if (i < 1) continue;
    let name: string;
    try {
      name = decodeURIComponent(part.slice(0, i)).slice(0, 40);
    } catch {
      continue;
    }
    const tz = part.slice(i + 1);
    if (name && isValidTz(tz)) people.push({ id: newId(), name, tz });
  }
  if (people.length === 0) return null;
  const b = params.get("b");
  return { people, benchmark: b && isValidTz(b) ? b : null };
}
