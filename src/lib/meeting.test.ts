import { describe, expect, it } from "vitest";
import { buildIcs, decodeMeeting, encodeMeeting, googleCalendarUrl, inviteText, looksLikeEmail, mailtoUrl, readMeetingHash, meetingHash, type Meeting } from "./meeting";

const m: Meeting = {
  title: "Weekly sync, café ☕",
  startMs: Date.UTC(2026, 8, 22, 15, 0),
  endMs: Date.UTC(2026, 8, 22, 17, 30),
  organizer: "Sam",
  people: [
    { name: "Sam", tz: "America/New_York" },
    { name: "Priya", tz: "Asia/Kolkata", city: "Mumbai" },
  ],
  message: "Hey!\nLet's catch up.",
  calendar: true,
};

describe("meeting links", () => {
  it("round-trips, including unicode and newlines", () => {
    expect(decodeMeeting(encodeMeeting(m))).toEqual(m);
  });
  it("round-trips through the hash", () => {
    expect(readMeetingHash(meetingHash(m))).toEqual(m);
  });
  it("rejects garbage", () => {
    expect(decodeMeeting("not-base64!!")).toBeNull();
    expect(decodeMeeting("e30")).toBeNull();
    expect(readMeetingHash("#p=Emma~Europe/London")).toBeNull();
  });
  const parse = () => JSON.parse(Buffer.from(encodeMeeting(m), "base64url").toString("utf8"));
  const pack = (o: object) => Buffer.from(JSON.stringify(o), "utf8").toString("base64url");
  it("rejects bad times and zones", () => {
    expect(decodeMeeting(pack({ ...parse(), e: m.startMs }))).toBeNull();
    expect(decodeMeeting(pack({ ...parse(), e: m.startMs + 3 * 86_400_000 }))).toBeNull();
    expect(decodeMeeting(pack({ ...parse(), p: [["X", "Mars/Base"]] }))).toBeNull();
  });
  it("drops invalid people but keeps valid ones", () => {
    const raw = parse();
    raw.p.push(["Bad", "Nope/Zone"]);
    expect(decodeMeeting(pack(raw))?.people).toHaveLength(2);
  });
  it("strips markup-length abuse", () => {
    const long = { ...m, title: "x".repeat(500), message: "y".repeat(900) };
    const out = decodeMeeting(encodeMeeting(long))!;
    expect(out.title.length).toBe(80);
    expect(out.message.length).toBe(280);
  });
});

describe("invite text", () => {
  it("shows each person's own local time", () => {
    const t = inviteText(m, "https://x.test/#meet=abc", false);
    expect(t).toContain("Sam: 11:00 AM – 1:30 PM");
    expect(t).toContain("Priya: 8:30 PM – 11:00 PM");
    expect(t).toContain("https://x.test/#meet=abc");
  });
});

describe("calendar", () => {
  const ics = buildIcs(m, "https://x.test/#meet=abc", false, Date.UTC(2026, 0, 1));
  it("writes UTC start and end", () => {
    expect(ics).toContain("DTSTART:20260922T150000Z");
    expect(ics).toContain("DTEND:20260922T173000Z");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("escapes commas and keeps lines short", () => {
    expect(ics).toContain("SUMMARY:Weekly sync\\, café ☕");
    ics.split("\r\n").forEach((l) => expect(l.length).toBeLessThanOrEqual(75));
  });
  it("builds a Google Calendar link", () => {
    const u = new URL(googleCalendarUrl(m, "https://x.test/", false));
    expect(u.searchParams.get("dates")).toBe("20260922T150000Z/20260922T173000Z");
    expect(u.searchParams.get("text")).toBe(m.title);
  });
  it("builds a mailto with bcc", () => {
    const u = mailtoUrl(m, "https://x.test/", false, ["a@b.co", "c@d.io"]);
    expect(u.startsWith("mailto:?")).toBe(true);
    expect(u).toContain("bcc=a%40b.co%2Cc%40d.io");
    expect(u).not.toContain("+");
  });
});

describe("looksLikeEmail", () => {
  it("accepts and rejects", () => {
    expect(looksLikeEmail("emma@example.com")).toBe(true);
    expect(looksLikeEmail("Emma")).toBe(false);
    expect(looksLikeEmail("a@b")).toBe(false);
  });
});
