import { downloadText, durationText, relativeFromNow } from "../lib/browser";
import { cityName } from "../lib/cities";
import { buildIcs, googleCalendarUrl, inviteText, type Meeting } from "../lib/meeting";
import { calendarDayOf } from "../lib/meetingDay";
import { personRange, type Span } from "../lib/summary";
import { periodOf } from "../lib/windows";
import { browserTz, formatDate, localHour, tzLabel } from "../lib/time";
import Avatar from "./Avatar";
import { ArrowRight, Calendar, Copy, Download } from "./Icons";

interface Props {
  meeting: Meeting;
  now: number;
  is24h: boolean;
  copy: (text: string, ok: string) => void;
  onLeave: () => void;
}

export default function SharedMeeting({ meeting, now, is24h, copy, onLeave }: Props) {
  const me = browserTz();
  const span: Span = { startMs: meeting.startMs, endMs: meeting.endMs };
  const url = location.href;
  const mine = personRange(span, me, is24h, calendarDayOf(span.startMs, me));
  const past = meeting.endMs < now;

  return (
    <div className="stack">
      <section className="invited">
        <div className="eyebrow">{past ? "This meeting has passed" : "You're invited"}</div>
        <h1>{meeting.title}</h1>
        {meeting.organizer && <p className="muted">Proposed by {meeting.organizer}</p>}
        {meeting.message && <blockquote>{meeting.message}</blockquote>}
      </section>

      <section className="summary">
        <span className="summary-icon"><Calendar size={24} /></span>
        <div>
          <div className="summary-date">Your time · {formatDate(span.startMs, me)}</div>
          <div className="summary-time">{mine.text}</div>
          <div className="summary-sub">
            {cityName(me)} {tzLabel(span.startMs, me)} · {durationText(span.endMs - span.startMs)} · {relativeFromNow(span.startMs, now)}
            {mine.hint ? ` · ${mine.hint}` : ""}
          </div>
        </div>
      </section>

      {!past && periodOf(localHour(span.startMs, me)).key === "night" && (
        <div className="status warn" role="status">Heads up: this is during the night where you are. Reply to the organizer if another time suits you better.</div>
      )}

      {meeting.calendar && !past && (
        <div className="cta-row">
          <a className="btn primary" href={googleCalendarUrl(meeting, url, is24h)} target="_blank" rel="noopener noreferrer"><Calendar size={16} /> Google Calendar</a>
          <button className="btn" onClick={() => downloadText("meeting.ics", buildIcs(meeting, url, is24h), "text/calendar")}><Download size={16} /> Apple / Outlook (.ics)</button>
        </div>
      )}

      <section className="block">
        <h2>Everyone's time</h2>
        <div className="list">
          {meeting.people.map((p, i) => {
            const r = personRange(span, p.tz, is24h, calendarDayOf(span.startMs, p.tz));
            return (
              <div className="local" key={i}>
                <Avatar name={p.name} index={i} size={44} />
                <div className="local-who">
                  <b>{p.name}{p.tz === me ? " (your zone)" : ""}</b>
                  <small>{p.city ?? cityName(p.tz)} · {tzLabel(span.startMs, p.tz)}</small>
                </div>
                <div className="local-when">
                  <small>{formatDate(span.startMs, p.tz)}{r.hint ? ` · ${r.hint}` : ""}</small>
                  <b>{r.text}</b>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="cta-row">
        <button className="btn" onClick={() => copy(inviteText(meeting, url, is24h), "Details copied.")}><Copy size={16} /> Copy details</button>
        <button className="btn" onClick={onLeave}>Find your own time <ArrowRight size={16} /></button>
      </div>
    </div>
  );
}
