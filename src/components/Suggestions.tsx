import { useState } from "react";
import { ArrowRight } from "./Icons";

export interface SuggestItem {
  start: number;
  end: number;
  sub: string;
  warn: boolean;
}

interface Props {
  items: SuggestItem[];
  loose: boolean; // nothing fits everyone, so these are the closest options
  selection: { start: number; end: number } | null;
  range: (start: number, end: number) => string;
  onChoose: (i: SuggestItem) => void;
  onNextDay: () => void;
}

const SHOWN = 3;

export default function Suggestions({ items, loose, selection, range, onChoose, onNextDay }: Props) {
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
      <div className="sugg-title">
        <h2 id="sugg-h">{loose ? "Closest times" : "Suggested times"}</h2>
        {loose && <p>No time suits everyone on this day. You can still pick one. We'll say who may not be available.</p>}
      </div>
      <div className="radio-list" role="radiogroup" aria-label="Suggested times">
        {list.map((w) => {
          const on = !!selection && selection.start === w.start && selection.end === w.end;
          return (
            <button key={w.start} className={"radio-card" + (on ? " on" : "")} role="radio" aria-checked={on} onClick={() => onChoose(w)}>
              <span className="radio"><i /></span>
              <span className="rc-text">
                <b>{range(w.start, w.end)}</b>
                <small className={w.warn ? "warn" : ""}>{w.sub}</small>
              </span>
            </button>
          );
        })}
      </div>
      {items.length > SHOWN && (
        <button className="more-btn" onClick={() => setExpanded((e) => !e)}>
          {expanded ? "Fewer times" : "More times"} <ArrowRight size={14} />
        </button>
      )}
    </section>
  );
}
