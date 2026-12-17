import { useState } from "react";
import { ArrowRight } from "./Icons";

export interface SuggestItem {
  start: number;
  end: number;
  hrs: number;
  sub: string; // "Everyone awake" or "Alex outside awake hours"
  warn: boolean;
}

interface Props {
  items: SuggestItem[];
  loose: boolean; // nothing fits everyone, so these are the closest options
  slot: { startMs: number; endMs: number } | null;
  cols: number[];
  range: (start: number, end: number) => string;
  onChoose: (i: SuggestItem) => void;
  onNextDay: () => void;
}

const SHOWN = 3;

export default function Suggestions({ items, loose, slot, cols, range, onChoose, onNextDay }: Props) {
  const [expanded, setExpanded] = useState(false);
  const list = expanded ? items : items.slice(0, SHOWN);

  if (items.length === 0) {
    return (
      <section className="sugg" aria-labelledby="sugg-h">
        <h2 id="sugg-h">Suggested times</h2>
        <div className="sugg-empty">
          <span>Nothing to suggest for this day.</span>
          <button className="btn" onClick={onNextDay}>Check the next day</button>
        </div>
      </section>
    );
  }

  return (
    <section className="sugg" aria-labelledby="sugg-h">
      <div className="sugg-head">
        <div className="sugg-title">
          <h2 id="sugg-h">{loose ? "Closest times" : "Suggested times"}</h2>
          {loose && <p>No time suits everyone on this day. You can still pick one. We'll say who may not be available.</p>}
        </div>
        {items.length > SHOWN && (
          <button className="more-btn" onClick={() => setExpanded((e) => !e)}>
            {expanded ? "Fewer times" : `More times (${items.length - SHOWN})`} <ArrowRight size={14} />
          </button>
        )}
      </div>
      <div className="radio-list" role="radiogroup" aria-label={loose ? "Closest times" : "Suggested times"}>
        {list.map((w) => {
          const on = !!slot && slot.startMs === cols[w.start] && slot.endMs === cols[w.end] + 3_600_000;
          return (
            <button key={w.start} className={"radio-card" + (on ? " on" : "")} role="radio" aria-checked={on} onClick={() => onChoose(w)}>
              <span className="radio"><i /></span>
              <span className="rc-text">
                <span className="rc-top"><b>{range(w.start, w.end)}</b><em>{w.hrs} {w.hrs === 1 ? "hr" : "hrs"}</em></span>
                <small className={w.warn ? "warn" : "ok"}>{w.sub}</small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
