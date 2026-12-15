import { describe, expect, it } from "vitest";
import { buildShareHash, readShareHash, sanitize, defaultState, type Person } from "./storage";

const people: Person[] = [
  { id: "1", name: "Emma", tz: "Europe/London", city: "London" },
  { id: "2", name: "Dr. Ana ~ Silva, Jr", tz: "America/Sao_Paulo", city: "São Paulo, Brazil" },
  { id: "3", name: "Priya", tz: "Asia/Kolkata" },
];

describe("planner links", () => {
  it("round-trips people, cities, zone, hours, day and name", () => {
    const hash = buildShareHash(people, "Asia/Tokyo", { awakeFrom: 9, awakeTo: 18, date: { year: 2026, month: 11, day: 16 }, name: "Q1 review & sync" });
    const out = readShareHash(hash)!;
    expect(out.people.map(({ name, tz, city }) => ({ name, tz, city }))).toEqual([
      { name: "Emma", tz: "Europe/London", city: "London" },
      { name: "Dr. Ana ~ Silva, Jr", tz: "America/Sao_Paulo", city: "São Paulo, Brazil" },
      { name: "Priya", tz: "Asia/Kolkata", city: undefined },
    ]);
    expect(out.benchmark).toBe("Asia/Tokyo");
    expect(out.awake).toEqual([9, 18]);
    expect(out.date).toEqual({ year: 2026, month: 11, day: 16 });
    expect(out.name).toBe("Q1 review & sync");
  });
  it("still reads old two-part links", () => {
    const out = readShareHash("#p=Emma~Europe/London,Alex~America/Los_Angeles&b=Asia/Tokyo")!;
    expect(out.people).toHaveLength(2);
    expect(out.awake).toBeNull();
    expect(out.date).toBeNull();
  });
  it("skips bad zones and ignores bad extras", () => {
    const out = readShareHash("#p=A~Mars/Base,B~Europe/Paris&h=20-5&d=2026-13-40&b=Nope/Zone")!;
    expect(out.people.map((p) => p.name)).toEqual(["B"]);
    expect(out.awake).toBeNull();
    expect(out.date).toBeNull();
    expect(out.benchmark).toBeNull();
  });
  it("returns null with no usable people or other hashes", () => {
    expect(readShareHash("#p=A~Mars/Base")).toBeNull();
    expect(readShareHash("#meet=abc")).toBeNull();
    expect(readShareHash("")).toBeNull();
  });
});

describe("sanitize", () => {
  it("keeps saved data safe", () => {
    const base = defaultState(false);
    const out = sanitize({ people: [{ name: "X", tz: "Bad/Zone" }, { id: "a", name: "Y", tz: "Asia/Tokyo" }], awakeFrom: 30, awakeTo: 2, groupName: "  " }, base);
    expect(out.people).toHaveLength(1);
    expect(out.awakeFrom).toBeLessThan(out.awakeTo);
    expect(out.groupName).toBe(base.groupName);
  });
});
