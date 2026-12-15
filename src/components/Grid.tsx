import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { formatClock, formatCompact, formatTime, HOUR_MS, wallTimeAt } from "../lib/time";
import { PERIOD_COLORS, nameColor } from "../lib/theme";
import { cityName } from "../lib/cities";
import { periodOf } from "../lib/windows";
import type { Row } from "../lib/summary";
import { X } from "./Icons";

export interface Selection {
  start: number;
  end: number;
}

interface Props {
  rows: Row[];
  cols: number[];
  hours: number[][];
  free: boolean[];
  selection: Selection | null;
  is24h: boolean;
  benchTz: string;
  nowMs: number | null; // only set when the grid shows today
  tickNow: number;
  onSelect: (anchor: number, head: number) => void;
  onClear: () => void;
  onRemove: (id: string) => void;
  anchorRef: React.MutableRefObject<number>;
}

export default function Grid({ rows, cols, hours, free, selection, is24h, benchTz, nowMs, tickNow, onSelect, onClear, onRemove, anchorRef }: Props) {
  const dragging = useRef(false);
  const n = cols.length;

  const colAt = (e: PointerEvent): number | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-col]");
    return el ? Number(el.dataset.col) : null;
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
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
    const head = selection ? (anchorRef.current === selection.start ? selection.end : selection.start) : Math.floor(n / 2);
    let next = head;
    if (e.key === "ArrowRight") next = Math.min(n - 1, head + 1);
    else if (e.key === "ArrowLeft") next = Math.max(0, head - 1);
    else if (e.key === "Escape") return onClear();
    else return;
    e.preventDefault();
    if (!selection) anchorRef.current = next;
    else if (!e.shiftKey) anchorRef.current = next;
    onSelect(anchorRef.current, next);
  };

  // Position of the "now" line across the strips, as a fraction of the day.
  let nowPos: number | null = null;
  if (nowMs !== null) {
    const i = cols.findIndex((c) => nowMs >= c && nowMs < c + HOUR_MS);
    if (i >= 0) nowPos = (i + (nowMs - cols[i]) / HOUR_MS) / n;
  }

  const labelEvery = 3;
  const benchHour = (i: number) => wallTimeAt(cols[i], benchTz).hour;

  return (
    <div
      className="grid-wrap"
      tabIndex={0}
      role="group"
      aria-label="Timezone grid. Use left and right arrow keys to pick a time, shift to extend, escape to clear."
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      {rows.map((r, ri) => (
        <div className="row" key={r.id}>
          <div className="row-label">
            <div className="row-text">
              <div className="row-name" style={{ color: r.id === "you" ? "var(--text)" : nameColor(ri) }}>{r.name}</div>
              <div className="row-sub">
                {cityName(r.tz)} · {formatTime(tickNow, r.tz, is24h)}
              </div>
            </div>
            {r.id !== "you" && (
              <button className="icon-btn ghost" onClick={() => onRemove(r.id)} aria-label={`Remove ${r.name}`}>
                <X size={14} />
              </button>
            )}
          </div>
          <div className="strip">
            {cols.map((c, i) => {
              const h = hours[ri][i];
              const p = periodOf(h);
              const col = PERIOD_COLORS[p.key];
              const selected = selection && i >= selection.start && i <= selection.end;
              const showLabel = benchHour(i) % labelEvery === 0;
              const w = wallTimeAt(c, r.tz);
              return (
                <div
                  key={c}
                  data-col={i}
                  className={"cell" + (selected ? " sel" : free[i] ? " free" : "")}
                  style={{ background: col.bg, color: col.ink }}
                  title={`${formatTime(c, r.tz, is24h)} · ${p.label}`}
                >
                  {showLabel && <span>{formatCompact(w.hour, w.minute, is24h)}</span>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="row axis">
        <div className="row-label" />
        <div className="strip axis-strip">
          {cols.map((c, i) => (
            <div key={c} className="axis-cell">
              {benchHour(i) % labelEvery === 0 ? formatClock(benchHour(i), 0, is24h) : ""}
            </div>
          ))}
        </div>
      </div>
      {nowPos !== null && (
        <div className="now-layer" aria-hidden="true">
          <div className="now-line" style={{ left: `${nowPos * 100}%` }}>
            <span>now</span>
          </div>
        </div>
      )}
    </div>
  );
}
