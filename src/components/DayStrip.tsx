import { calendarDay, type CalendarDay } from "../lib/time";
import { Calendar, ChevronLeft, ChevronRight } from "./Icons";

interface Props {
  now: number;
  tz: string;
  count: number;
  stripStart: number;
  selected: number;
  day: CalendarDay;
  onSelect: (offset: number) => void;
  onPickDate: (d: CalendarDay) => void;
}

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const iso = (d: CalendarDay) => `${d.year}-${String(d.month + 1).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

export default function DayStrip({ now, tz, count, stripStart, selected, day, onSelect, onPickDate }: Props) {
  const chips = Array.from({ length: count }, (_, k) => {
    const offset = stripStart + k;
    const d = calendarDay(now, tz, offset);
    const wd = WD[new Date(Date.UTC(d.year, d.month, d.day)).getUTCDay()];
    return { offset, label: offset === 0 ? "Today" : wd, date: `${MON[d.month]} ${d.day}` };
  });

  return (
    <div className="daystrip" role="group" aria-label="Choose a day">
      <button className="sq-btn hide-sm" onClick={() => onSelect(selected - 1)} aria-label="Previous day"><ChevronLeft size={18} /></button>
      <div className="chips" style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}>
        {chips.map((c) => (
          <button key={c.offset} className={"chip" + (c.offset === selected ? " on" : "")} onClick={() => onSelect(c.offset)} aria-pressed={c.offset === selected}>
            <span>{c.label}</span>
            <b>{c.date}</b>
          </button>
        ))}
      </div>
      <button className="sq-btn hide-sm" onClick={() => onSelect(selected + 1)} aria-label="Next day"><ChevronRight size={18} /></button>
      <button className="today-btn hide-sm" onClick={() => onSelect(0)} disabled={selected === 0}>Today</button>
      <label className="cal-btn" aria-label="Pick a date">
        <Calendar size={20} />
        <input
          type="date"
          value={iso(day)}
          onChange={(e) => {
            const [y, m, d] = e.target.value.split("-").map(Number);
            if (y && m && d) onPickDate({ year: y, month: m - 1, day: d });
          }}
        />
      </label>
    </div>
  );
}
