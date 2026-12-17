// A meeting proposal lives entirely in the link: no server, no account.
import { isValidTz } from "./time";
import { personRange, type Span } from "./summary";
import { calendarDayOf } from "./meetingDay";

export interface MeetingPerson {
  name: string;
  tz: string;
  city?: string;
}

export interface Meeting {
  title: string;
  startMs: number;
  endMs: number; // exclusive
  organizer: string;
  people: MeetingPerson[]; // everyone invited, organizer included
  message: string;
  calendar: boolean; // show add-to-calendar buttons on the shared page
}

export const LIMITS = { title: 80, name: 40, message: 280, people: 13 };

// ---------- link encoding ----------

function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeMeeting(m: Meeting): string {
  const compact = {
    v: 1,
    t: m.title,
    s: m.startMs,
    e: m.endMs,
    o: m.organizer,
    p: m.people.map((p) => (p.city ? [p.name, p.tz, p.city] : [p.name, p.tz])),
    m: m.message,
    c: m.calendar ? 1 : 0,
  };
  return toBase64Url(JSON.stringify(compact));
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Reads a link payload. Returns null for anything that is not a well-formed meeting. */
export function decodeMeeting(encoded: string): Meeting | null {
  try {
    const raw = JSON.parse(fromBase64Url(encoded));
    if (!raw || raw.v !== 1) return null;
    const startMs = Number(raw.s);
    const endMs = Number(raw.e);
    const lo = Date.UTC(2000, 0, 1);
    const hi = Date.UTC(2100, 0, 1);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
    if (startMs < lo || endMs > hi || endMs <= startMs || endMs - startMs > 24 * 3_600_000) return null;
    if (!Array.isArray(raw.p)) return null;
    const people: MeetingPerson[] = [];
    for (const item of raw.p.slice(0, LIMITS.people)) {
      if (!Array.isArray(item)) continue;
      const name = str(item[0], LIMITS.name);
      const tz = typeof item[1] === "string" ? item[1] : "";
      const city = str(item[2], 60);
      if (name && isValidTz(tz)) people.push(city ? { name, tz, city } : { name, tz });
    }
    if (people.length === 0) return null;
    return {
      title: str(raw.t, LIMITS.title) || "Meeting",
      startMs,
      endMs,
      organizer: str(raw.o, LIMITS.name),
      people,
      message: str(raw.m, LIMITS.message),
      calendar: raw.c === 1,
    };
  } catch {
    return null;
  }
}

export const MEETING_KEY = "meet";

export function meetingHash(m: Meeting): string {
  return `#${MEETING_KEY}=${encodeMeeting(m)}`;
}

export function readMeetingHash(hash: string): Meeting | null {
  const m = hash.match(/^#meet=([A-Za-z0-9_-]+)$/);
  return m ? decodeMeeting(m[1]) : null;
}

export function meetingUrl(m: Meeting, base: string): string {
  return base + meetingHash(m);
}

// ---------- text for people ----------

export function describeFor(m: Meeting, is24h: boolean, tz: string): string {
  const span: Span = { startMs: m.startMs, endMs: m.endMs };
  return personRange(span, tz, is24h, calendarDayOf(m.startMs, tz)).text;
}

/** Plain-text invite, with each person's own local time. */
export function inviteText(m: Meeting, url: string, is24h: boolean): string {
  const span: Span = { startMs: m.startMs, endMs: m.endMs };
  const lines = m.people.map((p) => {
    const ref = calendarDayOf(m.startMs, p.tz);
    return `• ${p.name}: ${personRange(span, p.tz, is24h, ref).text}, ${dateText(m.startMs, p.tz)}`;
  });
  const head = m.message ? `${m.message}\n\n` : "";
  return `${head}${m.title}\n${lines.join("\n")}\n\nSee it in your own time: ${url}`;
}

function dateText(ms: number, tz: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" }).format(ms);
}

// ---------- calendar ----------

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

function fold(line: string): string {
  // Lines over 75 characters wrap with a leading space. Good enough for the ASCII and short UTF-8 we write.
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = " " + rest.slice(74);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function buildIcs(m: Meeting, url: string, is24h: boolean, nowMs = Date.now()): string {
  const description = inviteText({ ...m, message: m.message }, url, is24h);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Meetwell//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${m.startMs}-${m.endMs}@meetwell`,
    `DTSTAMP:${stamp(nowMs)}`,
    `DTSTART:${stamp(m.startMs)}`,
    `DTEND:${stamp(m.endMs)}`,
    `SUMMARY:${icsEscape(m.title)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(m: Meeting, url: string, is24h: boolean): string {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: m.title,
    dates: `${stamp(m.startMs)}/${stamp(m.endMs)}`,
    details: inviteText(m, url, is24h),
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function mailtoUrl(m: Meeting, url: string, is24h: boolean, emails: string[]): string {
  const q = new URLSearchParams({ subject: m.title, body: inviteText(m, url, is24h) });
  if (emails.length) q.set("bcc", emails.join(","));
  // mailto wants %20, not +
  return `mailto:?${q.toString().replace(/\+/g, "%20")}`;
}

export const looksLikeEmail = (s: string) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(s.trim());
