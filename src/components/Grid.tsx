import { useMemo, useRef, type KeyboardEvent, type MutableRefObject, type PointerEvent } from "react";
import { cityName } from "../lib/cities";
import type { Row } from "../lib/summary";
import { dayOf, formatDate, formatHourShort, formatTime, HOUR_MS, tzLabel, wallTimeAt } from "../lib/time";
import { groupRuns } from "../lib/windows";
import Avatar from "./Avatar";
import { Home } from "./Icons";

export interface Selection {
  start: number;
  end: number;
}

interface Props {
  rows: Row[];
  cols: number[];
  awake: boolean[][]; // [row][col]
  selection: Selection | null;
  is24h: boolean;
  benchTz: string;
  nowMs: number | null; // only set when the grid shows today
  onSelect: (anchor: number, head: number) => void;
  onClear: () => void;
  anchorRef: MutableRefObject<number>;
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
function dayTag(ms: number, tz: string): string {
  let f = dateFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", day: "numeric" });
    dateFormatters.set(tz, f);
  }
  const parts = f.formatToParts(ms);
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${get("weekday")} ${get("day")}`;
}

export default function Grid({ rows, cols, awake, selection, is24h, benchTz, nowMs, onSelect, onClear, anchorRef }: Props) {
  const dragging = useRef(false);
  const n = cols.length;
  const pct = (i: number) => `${(i / n) * 100}%`;

  const colAt = (e: PointerEvent): number | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-col]");
    return el ? Number(el.dataset.col) : null;
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const c = colAt(e);
    if (c === null) return;
    dragging.current = true;
    anchorRef.current = c;
    onSelect(c, c);
  };
  const move = (e: PointerEvent) => {
    if (!dragging.current) return;
    const c = colAt(e);
    if (c !== null) onSelect(anchorRef.current, c);
  };
  const up = () => {
    dragging.current = false;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onClear();
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const head = selection ? (anchorRef.current === selection.start ? selection.end : selection.start) : Math.floor(n / 2);
    const next = e.key === "ArrowRight" ? Math.min(n - 1, head + 1) : Math.max(0, head - 1);
    if (!selection || !e.shiftKey) anchorRef.current = next;
    onSelect(anchorRef.current, next);
  };

  const segments = useMemo(() => awake.map((flags) => groupRuns(flags)), [awake]);
  // Each person's own calendar date along the strip: a tag at the start and after each midnight.
  const dateTags = useMemo(
    () =>
      rows.map((r) => {
        const tags: { i: number; label: string; split: boolean }[] = [];
        let prev = "";
        cols.forEach((c, i) => {
          const d = dayOf(c, r.tz);
          const k = `${d.year}-${d.month}-${d.day}`;
          if (k !== prev) tags.push({ i, label: dayTag(c, r.tz), split: i > 0 });
          prev = k;
        });
        return tags;
      }),
    [rows, cols],
  );

  const axis = cols.map((c, i) => ({ i, h: wallTimeAt(c, benchTz).hour })).filter((x) => x.h % 3 === 0);

  let nowPos: number | null = null;
  if (nowMs !== null) {
    const i = cols.findIndex((c) => nowMs >= c && nowMs < c + HOUR_MS);
    if (i >= 0) nowPos = (i + (nowMs - cols[i]) / HOUR_MS) / n;
  }
  const at = selection ? cols[selection.start] : nowMs ?? cols[0];

  return (
    <div
      className="g"
      tabIndex={0}
      role="group"
      aria-label="Timezone grid. Use the left and right arrow keys to pick a time. Shift extends it. Escape clears it."
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <div className="g-pillrow"><div className="g-label" /><div className="g-track-area" /></div>
      <div className="g-axis">
        <div className="g-label" />
        <div className="g-track-area">
          {axis.map(({ i, h }) => (
            <span key={i} className={h % 6 === 0 ? "" : "minor"} style={{ left: pct(i) }}>{formatHourShort(h, is24h)}</span>
          ))}
        </div>
      </div>

      {rows.map((r, ri) => (
        <div className="g-row" key={r.id}>
          <div className="g-label">
            <Avatar name={r.name} index={ri} size={40} />
            <div className="g-who">
              <b>{r.name}{r.id === "you" && <Home size={13} />}</b>
              <span className="g-time">{formatTime(at, r.tz, is24h)}</span>
              <small>{r.city ?? cityName(r.tz)}<span className="hide-sm"> · {tzLabel(at, r.tz)}</span></small>
            </div>
          </div>
          <div className="g-track-area">
            <div className="g-track">
              {segments[ri].map((s) => (
                <i key={s.start} className="g-awake" style={{ left: pct(s.start), width: `${((s.end - s.start + 1) / n) * 100}%` }} />
              ))}
              {dateTags[ri].map((t) => (
                <span key={t.i} className={"g-date" + (t.split ? " split" : "")} style={{ left: pct(t.i) }}>{t.label}</span>
              ))}
              <div className="g-cells">
                {cols.map((c, i) => (
                  <span key={c} data-col={i} title={`${formatTime(c, r.tz, is24h)} for ${r.name}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="g-overlay" aria-hidden="true">
        <div className="g-label" />
        <div className="g-layer">
          {axis.map(({ i }) => <i key={i} className="g-gl" style={{ left: pct(i) }} />)}
          {nowPos !== null && <div className="g-now" style={{ left: `${nowPos * 100}%` }}><span>now</span></div>}
          {selection && (
            <>
              <div className="g-band" style={{ left: pct(selection.start), width: `${((selection.end - selection.start + 1) / n) * 100}%` }} />
              <div className="g-line" style={{ left: pct(selection.start) }}>
                <span className={"g-pill" + (selection.start / n > 0.88 ? " r" : selection.start / n < 0.05 ? " l" : "")}>
                  <i>{formatDate(cols[selection.start], benchTz)}</i>
                  {formatTime(cols[selection.start], benchTz, is24h)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
