import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AddPerson from "./components/AddPerson";
import Grid, { type Selection } from "./components/Grid";
import { ChevronLeft, ChevronRight, Link, Sparkles, Users } from "./components/Icons";
import Settings from "./components/Settings";
import WindowCard from "./components/WindowCard";
import { cityName } from "./lib/cities";
import { buildShareHash, loadState, newId, saveState, type AppState } from "./lib/storage";
import { spanFor, summaryText, type Row } from "./lib/summary";
import { themeVars } from "./lib/theme";
import { browserTz, calendarDay, dayColumns, formatClock, formatDayLabel, formatTime, localHour } from "./lib/time";
import { freeColumns, groupRuns, recommend } from "./lib/windows";

const MAX_PEOPLE = 12;

export default function App() {
  const me = useMemo(() => browserTz(), []);
  const [state, setState] = useState<AppState>(() =>
    loadState(window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false),
  );
  const [dayOffset, setDayOffset] = useState(0);
  const [sel, setSel] = useState<{ anchor: number; head: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState("");
  const anchorRef = useRef(0);
  const toastTimer = useRef<number | undefined>(undefined);

  const patch = useCallback((p: Partial<AppState>) => setState((s) => ({ ...s, ...p })), []);

  // Save settings, apply theme tokens, and drop a share hash once it has been read.
  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(themeVars(state.theme))) root.style.setProperty(k, v);
    root.style.colorScheme = state.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.theme === "dark" ? "#0A0A0D" : "#F5F5F7");
  }, [state.theme]);
  useEffect(() => {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }, []);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const rows: Row[] = useMemo(
    () => (state.includeYou ? [{ id: "you", name: "You", tz: me }, ...state.people] : state.people),
    [state.includeYou, state.people, me],
  );
  const bench = state.benchmark ?? me;
  const benchLabel = bench === me ? "your" : `${cityName(bench)}'s`;

  const benchOptions = useMemo(() => {
    const zones = new Set<string>([me, ...rows.map((r) => r.tz), bench]);
    return [...zones].map((tz) => ({ tz, label: tz === me ? `${cityName(tz)} (you)` : cityName(tz) }));
  }, [rows, me, bench]);

  const day = useMemo(() => calendarDay(now, bench, dayOffset), [now, bench, dayOffset]);
  const cols = useMemo(() => dayColumns(day, bench), [day, bench]);
  const hours = useMemo(() => rows.map((r) => cols.map((c) => localHour(c, r.tz))), [rows, cols]);
  const free = useMemo(() => freeColumns(hours, state.awakeFrom, state.awakeTo), [hours, state.awakeFrom, state.awakeTo]);
  const freeRuns = useMemo(() => groupRuns(free), [free]);
  const picks = useMemo(() => recommend(hours), [hours]);
  const dateLabel = formatDayLabel(day, dayOffset);

  const selection: Selection | null = useMemo(() => {
    if (!sel) return null;
    const a = Math.min(sel.anchor, cols.length - 1);
    const h = Math.min(sel.head, cols.length - 1);
    return { start: Math.min(a, h), end: Math.max(a, h) };
  }, [sel, cols.length]);

  const select = useCallback((anchor: number, head: number) => setSel({ anchor, head }), []);
  const view = (start: number, end: number) => {
    anchorRef.current = start;
    setSel({ anchor: start, head: end });
  };

  const say = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2400);
  };
  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      say(ok);
    } catch {
      say("Could not copy. Select the text and copy it by hand.");
    }
  };

  const copyWindow = (start: number, end: number) =>
    copy(summaryText(rows, spanFor(cols, start, end), state.is24h, day, `${dateLabel} (${benchLabel} time)`), "Copied to clipboard");
  const share = () =>
    copy(`${location.origin}${location.pathname}${buildShareHash(state.people, state.benchmark)}`, "Link copied. It holds your people and zone, nothing else.");

  const addPerson = (name: string, tz: string) => patch({ people: [...state.people, { id: newId(), name, tz }] });
  const removePerson = (id: string) => {
    const people = state.people.filter((p) => p.id !== id);
    const stillThere = state.benchmark === null || state.benchmark === me || people.some((p) => p.tz === state.benchmark);
    patch({ people, benchmark: stillThere ? state.benchmark : null });
  };

  const fc = (ms: number) => formatTime(ms, bench, state.is24h);
  const range = (s: number, e: number) => `${fc(cols[s])} – ${fc(cols[e] + 3_600_000)} ${benchLabel} time`;
  const isToday = dayOffset === 0;

  return (
    <div className="page">
      <main className="shell">
        <header className="top">
          <div>
            <h1>When is everyone awake?</h1>
            <p className="lede">Each person's day as a strip of color. Where everyone is awake, the grid lights up.</p>
          </div>
          <div className="top-actions">
            <button className="btn" onClick={share} disabled={state.people.length === 0}><Link size={15} /> Share</button>
            <Settings theme={state.theme} is24h={state.is24h} onTheme={(theme) => patch({ theme })} on24h={(is24h) => patch({ is24h })} />
          </div>
        </header>

        <AddPerson onAdd={addPerson} full={state.people.length >= MAX_PEOPLE} />

        <section className="card controls" aria-label="Grid controls">
          <label className="field">
            <span>Align hours to</span>
            <select value={bench} onChange={(e) => patch({ benchmark: e.target.value === me ? null : e.target.value })}>
              {benchOptions.map((o) => <option key={o.tz} value={o.tz}>{o.label}</option>)}
            </select>
          </label>
          <div className="field">
            <span>Day</span>
            <div className="scrub">
              <button className="icon-btn" onClick={() => setDayOffset((d) => d - 1)} aria-label="Previous day"><ChevronLeft /></button>
              <div className="scrub-label" aria-live="polite">{dateLabel}</div>
              <button className="icon-btn" onClick={() => setDayOffset((d) => d + 1)} aria-label="Next day"><ChevronRight /></button>
              <button className="link-btn" onClick={() => setDayOffset(0)} disabled={isToday}>Today</button>
            </div>
          </div>
          <div className="field">
            <span>Free hours (everyone's own clock)</span>
            <div className="range-pick">
              <select aria-label="Free from" value={state.awakeFrom} onChange={(e) => patch({ awakeFrom: Math.min(+e.target.value, state.awakeTo - 1) })}>
                {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{formatClock(h, 0, state.is24h)}</option>)}
              </select>
              <span>to</span>
              <select aria-label="Free until" value={state.awakeTo} onChange={(e) => patch({ awakeTo: Math.max(+e.target.value, state.awakeFrom + 1) })}>
                {Array.from({ length: 24 }, (_, h) => h + 1).map((h) => <option key={h} value={h}>{formatClock(h, 0, state.is24h)}</option>)}
              </select>
            </div>
          </div>
          <label className="check">
            <input type="checkbox" checked={state.includeYou} onChange={(e) => patch({ includeYou: e.target.checked })} />
            <span>Include me ({cityName(me)})</span>
          </label>
        </section>

        <p className="hint-line">Drag across the grid to test a time. On a keyboard, focus the grid and use the arrow keys.</p>

        {rows.length === 0 ? (
          <div className="card empty"><Users size={28} /><p>Add someone above to see the overlap.</p></div>
        ) : (
          <section className="card grid-card">
            <Grid
              rows={rows} cols={cols} hours={hours} free={free} selection={selection} is24h={state.is24h}
              benchTz={bench} nowMs={isToday ? now : null} tickNow={now}
              onSelect={select} onClear={() => setSel(null)} onRemove={removePerson} anchorRef={anchorRef}
            />
            <div className="legend">
              <span><i className="sw day" /> Day</span>
              <span><i className="sw edge" /> Dawn / dusk</span>
              <span><i className="sw night" /> Night</span>
              <span><i className="sw free" /> Everyone free</span>
              <span className="legend-note">Hours shown in {benchLabel} time{cols.length !== 24 ? ` · this day has ${cols.length} hours (clocks change)` : ""}.</span>
            </div>
          </section>
        )}

        {selection && (
          <WindowCard
            title={range(selection.start, selection.end)} tone="blue" rows={rows} cols={cols}
            start={selection.start} end={selection.end} is24h={state.is24h} refDay={day} showPeriod
            onCopy={() => copyWindow(selection.start, selection.end)} onClear={() => setSel(null)}
          />
        )}

        {rows.length > 0 && (
          <>
            <section className="block">
              <h2><Sparkles size={16} /> Recommended windows</h2>
              <p className="sub">Ranked by comfort. Daytime wins, dusk is fine, nobody gets woken at 3am.</p>
              {picks.length === 0 ? (
                <p className="none">No hour on this day keeps everyone out of their night. Try another day or another zone.</p>
              ) : (
                picks.map((w, i) => (
                  <WindowCard
                    key={w.start} badge={`#${i + 1}`} title={range(w.start, w.end)} tone="teal" rows={rows} cols={cols}
                    start={w.start} end={w.end} is24h={state.is24h} refDay={day}
                    onView={() => view(w.start, w.end)} onCopy={() => copyWindow(w.start, w.end)}
                  />
                ))
              )}
            </section>

            <section className="block">
              <h2>Inside your free hours</h2>
              <p className="sub">Every column outlined on the grid, from {formatClock(state.awakeFrom, 0, state.is24h)} to {formatClock(state.awakeTo, 0, state.is24h)} for everyone.</p>
              {freeRuns.length === 0 ? (
                <p className="none">No hour works for everyone. Widen the free hours above.</p>
              ) : (
                freeRuns.map((w) => (
                  <WindowCard
                    key={w.start} title={range(w.start, w.end)} tone="amber" rows={rows} cols={cols}
                    start={w.start} end={w.end} is24h={state.is24h} refDay={day}
                    onView={() => view(w.start, w.end)} onCopy={() => copyWindow(w.start, w.end)}
                  />
                ))
              )}
            </section>
          </>
        )}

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
