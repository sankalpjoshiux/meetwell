import { nameColor } from "../lib/theme";
import { periodOf } from "../lib/windows";
import { PERIOD_COLORS } from "../lib/theme";
import { localHour, type CalendarDay } from "../lib/time";
import { personRange, spanFor, type Row } from "../lib/summary";
import { Copy } from "./Icons";

interface Props {
  title: string;
  badge?: string;
  tone: "teal" | "amber" | "blue";
  rows: Row[];
  cols: number[];
  start: number;
  end: number;
  is24h: boolean;
  refDay: CalendarDay;
  onView?: () => void;
  onCopy: () => void;
  onClear?: () => void;
  showPeriod?: boolean;
}

export default function WindowCard({ title, badge, tone, rows, cols, start, end, is24h, refDay, onView, onCopy, onClear, showPeriod }: Props) {
  const span = spanFor(cols, start, end);
  const mid = cols[Math.round((start + end) / 2)];
  return (
    <div className={`card window tone-${tone}`}>
      <div className="window-head">
        <div className="window-title">
          {badge && <span className="badge">{badge}</span>}
          <span className="window-time">{title}</span>
        </div>
        <div className="window-actions">
          {onView && <button className="link-btn" onClick={onView}>View on grid</button>}
          <button className="link-btn" onClick={onCopy}><Copy size={13} /> Copy</button>
          {onClear && <button className="link-btn muted" onClick={onClear}>Clear</button>}
        </div>
      </div>
      <ul className="window-list">
        {rows.map((r, i) => {
          const { text, hint } = personRange(span, r.tz, is24h, refDay);
          const p = periodOf(localHour(mid, r.tz));
          return (
            <li key={r.id}>
              {showPeriod && <span className="dot" style={{ background: PERIOD_COLORS[p.key].bg }} />}
              <b style={{ color: r.id === "you" ? "var(--text)" : nameColor(i) }}>{r.name}</b>
              <span className="range">{text}</span>
              {hint && <span className="hint">{hint}</span>}
              {showPeriod && <span className="hint">{p.label}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
