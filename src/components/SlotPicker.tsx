import { DURATIONS, fromTimeInput, STEP, toTimeInput } from "../lib/slot";
import { durationText } from "../lib/browser";
import { formatTime, type CalendarDay } from "../lib/time";

interface Props {
  slot: { startMs: number; endMs: number } | null;
  day: CalendarDay;
  tz: string;
  is24h: boolean;
  dayStart: number;
  dayEnd: number;
  onSlot: (startMs: number, endMs: number) => void;
}

export default function SlotPicker({ slot, day, tz, is24h, dayStart, dayEnd, onSlot }: Props) {
  const len = slot ? slot.endMs - slot.startMs : 60 * 60_000;
  const mins = Math.round(len / 60_000);
  const listed = DURATIONS.includes(mins);
  const options = listed ? DURATIONS : [...DURATIONS, mins].sort((a, b) => a - b);

  const setStart = (value: string) => {
    const start = fromTimeInput(day, tz, value);
    if (start === null) return;
    onSlot(start, start + len);
  };
  const setLen = (m: number) => {
    const start = slot ? slot.startMs : dayStart + 9 * 3_600_000;
    onSlot(start, start + m * 60_000);
  };

  return (
    <section className="pick" aria-labelledby="pick-h">
      <h2 id="pick-h">Pick your own time</h2>
      <p className="fine">Set any start and length, or drag on the timeline. It does not have to match a suggestion.</p>
      <div className="pick-row">
        <label>
          <span>Starts</span>
          <input
            type="time" step={STEP / 1000} value={slot ? toTimeInput(slot.startMs, tz) : ""}
            onChange={(e) => setStart(e.target.value)} aria-label="Start time"
          />
        </label>
        <label>
          <span>Length</span>
          <select value={mins} onChange={(e) => setLen(+e.target.value)} aria-label="Length">
            {options.map((m) => <option key={m} value={m}>{durationText(m * 60_000)}</option>)}
          </select>
        </label>
        <div className="pick-end" aria-live="polite">
          <span>Ends</span>
          <b>{slot ? formatTime(Math.min(slot.endMs, dayEnd + 24 * 3_600_000), tz, is24h) : "–"}</b>
        </div>
      </div>
    </section>
  );
}
