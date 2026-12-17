import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DayStrip from "./components/DayStrip";
import Grid, { type Slot } from "./components/Grid";
import { ArrowRight, Globe, Link, Users } from "./components/Icons";
import PeopleGroup from "./components/PeoplePanel";
import SelectedView from "./components/SelectedView";
import Settings from "./components/Settings";
import SharedMeeting from "./components/SharedMeeting";
import SlotPicker from "./components/SlotPicker";
import { outsideRows, shiftToDay } from "./lib/slot";
import Suggestions, { type SuggestItem } from "./components/Suggestions";
import { cityName } from "./lib/cities";
import { readMeetingHash, type Meeting } from "./lib/meeting";
import { nativeShare } from "./lib/browser";
import { buildShareHash, loadState, newId, readShareHash, saveState, type AppState } from "./lib/storage";
import { joinNames, type Row } from "./lib/summary";
import { themeColor, themeVars } from "./lib/theme";
import { browserTz, calendarDay, dayColumns, formatHourShort, formatTime, localHour, offsetFromToday, type CalendarDay } from "./lib/time";
import { useMedia } from "./lib/useMedia";
import { closest, inRange, recommend } from "./lib/windows";

const MAX_PEOPLE = 12;
const PRESETS = [
  { key: "waking", label: "Waking hours", from: 8, to: 21 },
  { key: "work", label: "Work hours", from: 9, to: 18 },
] as const;

export default function App() {
  const me = useMemo(() => browserTz(), []);
  const wide = useMedia("(min-width: 1024px)");
  const stripCount = wide ? 7 : 5;
  const [state, setState] = useState<AppState>(() =>
    loadState(window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false),
  );
  const [initialShare] = useState(() => readShareHash(location.hash));
  const [shared, setShared] = useState<Meeting | null>(() => readMeetingHash(location.hash));
  const [view, setView] = useState<"plan" | "share">("plan");
  const [dayOffset, setDayOffset] = useState(0);
  const [stripStart, setStripStart] = useState(0);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [customHours, setCustomHours] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState("");
  const custom = useRef(false); // true once the person set their own time
  const lastDay = useRef("");
  const toastTimer = useRef<number | undefined>(undefined);

  const patch = useCallback((p: Partial<AppState>) => setState((s) => ({ ...s, ...p })), []);

  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(themeVars(state.theme))) root.style.setProperty(k, v);
    root.style.colorScheme = state.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor(state.theme));
  }, [state.theme]);
  useEffect(() => {
    if (location.hash.startsWith("#p=")) history.replaceState(null, "", location.pathname + location.search);
    const onHash = () => setShared(readMeetingHash(location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const rows: Row[] = useMemo(
    () => (state.includeYou ? [{ id: "you", name: "You", tz: me, city: cityName(me) }, ...state.people] : state.people),
    [state.includeYou, state.people, me],
  );
  const bench = state.benchmark ?? me;
  const benchLabel = bench === me ? "your" : `${cityName(bench)}'s`;
  const benchOptions = useMemo(() => {
    const zones = new Set<string>([me, ...rows.map((r) => r.tz), bench]);
    return [...zones].map((tz) => ({ tz, label: tz === me ? `${cityName(tz)} (you)` : cityName(tz) }));
  }, [rows, me, bench]);

  const { awakeFrom: from, awakeTo: to } = state;
  const day = useMemo(() => calendarDay(now, bench, dayOffset), [now, bench, dayOffset]);
  const cols = useMemo(() => dayColumns(day, bench), [day, bench]);
  const hours = useMemo(() => rows.map((r) => cols.map((c) => localHour(c, r.tz))), [rows, cols]);
  const awake = useMemo(() => hours.map((row) => row.map((h) => inRange(h, from, to))), [hours, from, to]);
  const strict = useMemo(() => recommend(hours, from, to, { limit: 24 }), [hours, from, to]);
  const loose = useMemo(() => (strict.length ? [] : closest(hours, from, to, { limit: 12 })), [strict, hours, from, to]);
  const dayLong = useMemo(
    () => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" }).format(Date.UTC(day.year, day.month, day.day)),
    [day],
  );
  const dayKey = `${day.year}-${day.month}-${day.day}`;

  const items: SuggestItem[] = useMemo(() => {
    if (strict.length) {
      return strict.map((w) => ({ start: w.start, end: w.end, hrs: w.end - w.start + 1, sub: "Everyone awake", warn: false }));
    }
    return loose.map((w) => ({
      start: w.start,
      end: w.end,
      hrs: w.end - w.start + 1,
      sub: `${joinNames(w.outsideRows.map((i) => rows[i].name))} outside awake hours`,
      warn: true,
    }));
  }, [strict, loose, rows]);

  const dayStart = cols[0];
  const dayEnd = cols[cols.length - 1] + 3_600_000;
  const setFree = (startMs: number, endMs: number) => {
    custom.current = true;
    setSlot({ startMs, endMs });
  };
  const choose = (w: SuggestItem) => {
    custom.current = false;
    setSlot({ startMs: cols[w.start], endMs: cols[w.end] + 3_600_000 });
  };

  // Start on the best option when the people, hours or zone change. Keep a custom time when only the day changes.
  const signature = `${dayKey}|${bench}|${from}|${to}|${rows.map((r) => r.id + r.tz).join()}`;
  useEffect(() => {
    const dayOnly = lastDay.current !== "" && lastDay.current !== dayKey && custom.current;
    lastDay.current = dayKey;
    if (custom.current && slot) {
      setSlot(dayOnly ? shiftToDay(slot.startMs, slot.endMs, bench, day) : slot);
      return;
    }
    const first = items[0];
    setSlot(first ? { startMs: cols[first.start], endMs: cols[first.end] + 3_600_000 } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const outsideIds = useMemo(() => {
    const s = new Set<string>();
    if (!slot) return s;
    const flags = outsideRows(slot.startMs, slot.endMs, rows.map((r) => r.tz), from, to);
    rows.forEach((r, ri) => flags[ri] && s.add(r.id));
    return s;
  }, [slot, rows, from, to]);
  const outsideNames = rows.filter((r) => outsideIds.has(r.id)).map((r) => r.name);

  const say = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  };
  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      say(ok);
    } catch {
      say("Could not copy. Select the text and copy it by hand.");
    }
  };

  const selectDay = (off: number) => {
    setDayOffset(off);
    setStripStart((s) => (off < s ? off : off > s + stripCount - 1 ? off - (stripCount - 1) : s));
  };
  const pickDate = (d: CalendarDay) => selectDay(offsetFromToday(now, bench, d));

  const addPerson = (name: string, tz: string, city?: string) => patch({ people: [...state.people, { id: newId(), name, tz, city }] });
  const removePerson = (id: string) => {
    const people = state.people.filter((p) => p.id !== id);
    const stillThere = state.benchmark === null || state.benchmark === me || people.some((p) => p.tz === state.benchmark);
    patch({ people, benchmark: stillThere ? state.benchmark : null });
  };

  const fc = (ms: number) => formatTime(ms, bench, state.is24h);
  const range = (s: number, e: number) => `${fc(cols[s])} – ${fc(cols[e] + 3_600_000)}`;
  const slotRange = slot ? `${fc(slot.startMs)} – ${fc(slot.endMs)}` : "";
  const activePreset = PRESETS.find((p) => p.from === from && p.to === to)?.key;
  const hoursMode = customHours || !activePreset ? "custom" : activePreset;
  // Open a shared planner link on the day it was shared.
  const dateApplied = useRef(false);
  useEffect(() => {
    if (dateApplied.current || !initialShare?.date) return;
    dateApplied.current = true;
    const off = offsetFromToday(Date.now(), bench, initialShare.date);
    if (Math.abs(off) <= 400) selectDay(off);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sharePage = async () => {
    const url = shared
      ? location.href
      : `${location.origin}${location.pathname}${buildShareHash(state.people, state.benchmark, { awakeFrom: from, awakeTo: to, date: day, name: state.groupName })}`;
    const title = shared ? shared.title : `${state.groupName} on Meetwell`;
    if (await nativeShare({ title, text: shared ? "Here is the time, in your timezone." : "Find a time that works for everyone.", url })) return;
    copy(url, shared ? "Link copied." : "Link copied. It opens this same planner.");
  };

  const goHome = () => {
    history.replaceState(null, "", location.pathname + location.search);
    setShared(null);
    setView("plan");
  };

  const header = (
    <header className="top">
      <a className="brand" href={location.pathname} onClick={(e) => { e.preventDefault(); goHome(); }}>
        <img src="./favicon.svg" alt="" width={28} height={28} />
        <span>Meetwell</span>
      </a>
      <div className="top-actions">
        <button className="btn" onClick={sharePage} disabled={!shared && state.people.length === 0}><Link size={16} /> Share</button>
        <Settings theme={state.theme} is24h={state.is24h} onTheme={(theme) => patch({ theme })} on24h={(is24h) => patch({ is24h })} />
      </div>
    </header>
  );

  const shareView = (embedded: boolean) =>
    slot ? (
      <SelectedView
        embedded={embedded} rows={rows} span={slot} benchTz={bench} is24h={state.is24h}
        outsideIds={outsideIds} title={state.groupName} organizer={state.organizer}
        onTitle={(groupName) => patch({ groupName })} onOrganizer={(organizer) => patch({ organizer })}
        onBack={() => setView("plan")} copy={copy} say={say}
      />
    ) : (
      <div className="side-empty">Drag across the timeline or use Pick your own time. It appears here, ready to share.</div>
    );

  let body;
  if (shared) {
    body = <SharedMeeting meeting={shared} now={now} is24h={state.is24h} copy={copy} onLeave={goHome} />;
  } else if (!wide && view === "share" && slot) {
    body = shareView(false);
  } else {
    body = (
      <div className="stack">
        <div className="hero">
          <h1>Find a time that works for everyone</h1>
          <p>See when your people are awake, find the overlap, and share an invite in seconds. For team calls, clients, friends and family.</p>
        </div>

        <PeopleGroup
          groupName={state.groupName} people={state.people} includeYou={state.includeYou} me={me} max={MAX_PEOPLE}
          onName={(groupName) => patch({ groupName })} onAdd={addPerson} onRemove={removePerson}
          onIncludeYou={(includeYou) => patch({ includeYou })}
        />

        <div className="layout">
          <section className="panel main">
            <DayStrip now={now} tz={bench} count={stripCount} stripStart={stripStart} selected={dayOffset} day={day} onSelect={selectDay} onPickDate={pickDate} />

            {rows.length === 0 ? (
              <div className="empty"><Users size={28} /><p>Add someone to see the overlap.</p></div>
            ) : (
              <>
                <div className="day-head" key={"h" + dayKey}>
                  <h2>{dayLong}</h2>
                  <span>{dayOffset === 0 ? "Today · " : ""}{benchLabel} time</span>
                </div>

                <div className="grid-tools">
                  <label className="pill-select">
                    <Globe size={15} />
                    <select aria-label="Show times in" value={bench} onChange={(e) => patch({ benchmark: e.target.value === me ? null : e.target.value })}>
                      {benchOptions.map((o) => <option key={o.tz} value={o.tz}>{o.label}</option>)}
                    </select>
                  </label>
                  <div className="seg" role="group" aria-label="Awake hours">
                    {PRESETS.map((p) => (
                      <button key={p.key} className={hoursMode === p.key ? "on" : ""} onClick={() => { setCustomHours(false); patch({ awakeFrom: p.from, awakeTo: p.to }); }}>{p.label}</button>
                    ))}
                    <button className={hoursMode === "custom" ? "on" : ""} onClick={() => setCustomHours(true)}>Custom</button>
                  </div>
                </div>
                {hoursMode === "custom" && (
                  <div className="range-pick">
                    <span>Awake from</span>
                    <select aria-label="Awake from" value={from} onChange={(e) => patch({ awakeFrom: Math.min(+e.target.value, to - 1) })}>
                      {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{formatHourShort(h, state.is24h)}</option>)}
                    </select>
                    <span>to</span>
                    <select aria-label="Awake until" value={to} onChange={(e) => patch({ awakeTo: Math.max(+e.target.value, from + 1) })}>
                      {Array.from({ length: 24 }, (_, h) => h + 1).map((h) => <option key={h} value={h}>{formatHourShort(h, state.is24h)}</option>)}
                    </select>
                    <span className="muted">on everyone's own clock</span>
                  </div>
                )}

                <div className="timeline">
                  <div className="swap" key={"g" + dayKey}>
                    <Grid
                      rows={rows} cols={cols} awake={awake} slot={slot} is24h={state.is24h} benchTz={bench}
                      nowMs={dayOffset === 0 ? now : null} onSlot={setFree} onClear={() => setSlot(null)}
                    />
                  </div>
                  <div className="legend">
                    <span><i className="sw awake" /> Awake hours</span>
                    <span><i className="sw asleep" /> Usually asleep</span>
                    <span><i className="sw best" /> Selected time</span>
                    {cols.length !== 24 && <span className="legend-note">This day has {cols.length} hours (clocks change).</span>}
                  </div>
                </div>
                <p className="fine">Drag across the timeline to try any time, even outside awake hours. Or use the arrow keys.</p>

                <SlotPicker slot={slot} day={day} tz={bench} is24h={state.is24h} dayStart={dayStart} dayEnd={dayEnd} onSlot={setFree} />

                <Suggestions
                  items={items} loose={strict.length === 0} slot={slot} cols={cols} range={range}
                  onChoose={choose}
                  onNextDay={() => selectDay(dayOffset + 1)}
                />
              </>
            )}
          </section>

          {wide && <aside className="panel side">{shareView(true)}</aside>}
        </div>

        {!wide && slot && (
          <>
            {outsideNames.length > 0 && (
              <div className="status warn" role="status">
                <b>{joinNames(outsideNames)} might not be available.</b> {slotRange} is outside their awake hours. You can still share it.
              </div>
            )}
            <button className="btn primary big sticky" onClick={() => { setView("share"); window.scrollTo({ top: 0 }); }}>
              Next: share this time <ArrowRight size={18} />
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <main className="shell">
        {header}
        {body}
        <footer className="foot">
          <a className="bmc" href="https://www.buymeacoffee.com/sj.experiments" target="_blank" rel="noopener noreferrer">☕ Buy me a coffee</a>
          <span>
            Made with ❤️ by{" "}
            <a href="https://sankalpjoshi.design/?utm_source=meetwell&utm_medium=referral&utm_campaign=personal_brand&utm_content=portfolio_link" target="_blank" rel="noopener noreferrer">Sankalp Joshi</a>
          </span>
          <span className="privacy">Your people and settings stay in this browser. Nothing is sent anywhere.</span>
        </footer>
      </main>
      <div className="toast" role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
