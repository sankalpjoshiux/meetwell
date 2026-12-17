import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { cityName } from "../lib/cities";
import type { Row } from "../lib/summary";
import { dayOf, formatDate, formatHourShort, formatTime, HOUR_MS, tzLabel, wallTimeAt } from "../lib/time";
import { slotFromDrag, STEP } from "../lib/slot";
import { groupRuns } from "../lib/windows";
import Avatar from "./Avatar";
import { Home } from "./Icons";

export interface Slot {
  startMs: number;
  endMs: number;
}

interface Props {
  rows: Row[];
  cols: number[];
  awake: boolean[][]; // [row][col]
  slot: Slot | null;
  is24h: boolean;
  benchTz: string;
  nowMs: number | null; // only set when the grid shows today
  onSlot: (startMs: number, endMs: number) => void;
  onClear: () => void;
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

export default function Grid({ rows, cols, awake, slot, is24h, benchTz, nowMs, onSlot, onClear }: Props) {
  const drag = useRef<number | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const n = cols.length;
  const dayStart = cols[0];
  const dayEnd = cols[n - 1] + HOUR_MS;
  const total = dayEnd - dayStart;
  const frac = (ms: number) => Math.min(1, Math.max(0, (ms - dayStart) / total));
  const pct = (i: number) => `${(i / n) * 100}%`;

  const msAt = (clientX: number): number | null => {
    const r = layer.current?.getBoundingClientRect();
    if (!r || r.width === 0 || clientX < r.left) return null;
    return dayStart + Math.min(1, (clientX - r.left) / r.width) * total;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const ms = msAt(e.clientX);
    if (ms === null) return;
    drag.current = ms;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const s = slotFromDrag(ms, ms, dayStart, dayEnd);
    onSlot(s.startMs, s.endMs);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current === null) return;
    const ms = msAt(e.clientX);
    if (ms === null) return;
    const s = slotFromDrag(drag.current, ms, dayStart, dayEnd);
    onSlot(s.startMs, s.endMs);
  };
  const up = () => {
    drag.current = null;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onClear();
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const d = e.key === "ArrowRight" ? STEP : -STEP;
    const cur = slot ?? { startMs: dayStart + Math.floor(n / 2) * HOUR_MS, endMs: dayStart + Math.floor(n / 2) * HOUR_MS + HOUR_MS };
    if (!slot) return onSlot(cur.startMs, cur.endMs);
    if (e.shiftKey) {
      const end = Math.min(dayEnd, Math.max(cur.startMs + STEP, cur.endMs + d));
      return onSlot(cur.startMs, end);
    }
    const len = cur.endMs - cur.startMs;
    const start = Math.min(dayEnd - len, Math.max(dayStart, cur.startMs + d));
    onSlot(start, start + len);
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
  const at = slot ? slot.startMs : nowMs ?? cols[0];

  return (
    <div
      className="g"
      tabIndex={0}
      role="group"
      aria-label="Timezone grid. Use the left and right arrow keys to move the time in 15 minute steps. Shift with an arrow changes the length. Escape clears it."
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
                {cols.map((c) => (
                  <span key={c} title={`${formatTime(c, r.tz, is24h)} for ${r.name}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="g-overlay" aria-hidden="true">
        <div className="g-label" />
        <div className="g-layer" ref={layer}>
          {axis.map(({ i }) => <i key={i} className="g-gl" style={{ left: pct(i) }} />)}
          {nowPos !== null && <div className="g-now" style={{ left: `${nowPos * 100}%` }}><span>now</span></div>}
          {slot && (
            <>
              <div className="g-band" style={{ left: `${frac(slot.startMs) * 100}%`, width: `${(frac(slot.endMs) - frac(slot.startMs)) * 100}%` }} />
              <div className="g-line" style={{ left: `${frac(slot.startMs) * 100}%` }}>
                <span className={"g-pill" + (frac(slot.startMs) > 0.88 ? " r" : frac(slot.startMs) < 0.05 ? " l" : "")}>
                  <i>{formatDate(slot.startMs, benchTz)}</i>
                  {formatTime(slot.startMs, benchTz, is24h)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
