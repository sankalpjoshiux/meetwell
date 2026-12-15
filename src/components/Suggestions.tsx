import { useState } from "react";
import type { ScoredWindow } from "../lib/windows";

interface Props {
  top: ScoredWindow[];
  all: ScoredWindow[];
  selection: { start: number; end: number } | null;
  range: (start: number, end: number) => string;
  dateLabel: string;
  onChoose: (w: ScoredWindow) => void;
  onNextDay: () => void;
}

export default function Suggestions({ top, all, selection, range, dateLabel, onChoose, onNextDay }: Props) {
  const [expanded, setExpanded] = useState(false);
  const list = expanded ? all : top;

  return (
    <section className="block" aria-labelledby="sugg-h">
      <div className="block-head">
        <h2 id="sugg-h">Suggested times</h2>
        {all.length > top.length && (
          <button className="link-btn" onClick={() => setExpanded((e) => !e)}>{expanded ? "Show fewer" : "See all"}</button>
        )}
      </div>
      {list.length === 0 ? (
        <div className="card note">
          <b>No time works for everyone on this day.</b>
          <p>Try another day, or widen the awake hours.</p>
          <button className="btn" onClick={onNextDay}>Check the next day</button>
        </div>
      ) : (
        <div className="radio-list" role="radiogroup" aria-label="Suggested times">
          {list.map((w) => {
            const on = !!selection && selection.start === w.start && selection.end === w.end;
            const hrs = w.end - w.start + 1;
            return (
              <button key={w.start} className={"radio-card" + (on ? " on" : "")} role="radio" aria-checked={on} onClick={() => onChoose(w)}>
                <span className="radio"><i /></span>
                <span className="rc-text">
                  <b>{range(w.start, w.end)}</b>
                  <small>{dateLabel} · {hrs} {hrs === 1 ? "hr" : "hrs"} · everyone awake</small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
