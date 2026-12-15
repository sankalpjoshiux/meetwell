import { useState } from "react";
import { downloadText, durationText, nativeShare } from "../lib/browser";
import { cityName } from "../lib/cities";
import { buildIcs, inviteText, LIMITS, looksLikeEmail, mailtoUrl, meetingUrl, type Meeting } from "../lib/meeting";
import { personRange, type Row, type Span } from "../lib/summary";
import { calendarDayOf } from "../lib/meetingDay";
import { formatDate, tzLabel } from "../lib/time";
import Avatar from "./Avatar";
import { ArrowRight, Calendar, ChevronLeft, Copy, Download, Mail, Send, X } from "./Icons";

interface Props {
  rows: Row[];
  span: Span;
  benchTz: string;
  is24h: boolean;
  outsideIds: Set<string>;
  title: string;
  organizer: string;
  onTitle: (v: string) => void;
  onOrganizer: (v: string) => void;
  onBack: () => void;
  copy: (text: string, ok: string) => void;
  say: (msg: string) => void;
}

const DEFAULT_MESSAGE = "Hey! Here's a time that works for everyone.";

export default function SelectedView({ rows, span, benchTz, is24h, outsideIds, title, organizer, onTitle, onOrganizer, onBack, copy, say }: Props) {
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [calendar, setCalendar] = useState(true);
  const [emails, setEmails] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [emailErr, setEmailErr] = useState("");

  const meeting: Meeting = {
    title: title.trim() || "Meeting",
    startMs: span.startMs,
    endMs: span.endMs,
    organizer: organizer.trim(),
    people: rows.map((r) => ({ name: r.id === "you" ? organizer.trim() || "Organizer" : r.name, tz: r.tz, city: r.city })),
    message: message.trim(),
    calendar,
  };
  const url = meetingUrl(meeting, `${location.origin}${location.pathname}`);
  const benchRange = personRange(span, benchTz, is24h, calendarDayOf(span.startMs, benchTz)).text;
  const allAwake = outsideIds.size === 0;

  const addEmail = (raw: string) => {
    const parts = raw.split(/[\s,;]+/).filter(Boolean);
    if (parts.length === 0) return true;
    const bad = parts.filter((p) => !looksLikeEmail(p));
    if (bad.length) {
      setEmailErr(`"${bad[0]}" is not an email address.`);
      return false;
    }
    setEmails((cur) => [...new Set([...cur, ...parts.map((p) => p.toLowerCase())])].slice(0, 30));
    setEmailErr("");
    setDraft("");
    return true;
  };

  const send = async () => {
    const pending = draft.trim();
    let list = emails;
    if (pending) {
      if (!addEmail(pending)) return;
      list = [...new Set([...emails, ...pending.split(/[\s,;]+/).filter(Boolean).map((p) => p.toLowerCase())])];
    }
    if (list.length > 0) {
      window.location.href = mailtoUrl(meeting, url, is24h, list);
      say("Opening your email app with the invite ready.");
      return;
    }
    const shared = await nativeShare({ title: meeting.title, text: inviteText(meeting, url, is24h), url });
    if (!shared) copy(inviteText(meeting, url, is24h), "Invite copied. Paste it into any chat or email.");
  };

  return (
    <div className="stack">
      <div className="subhead">
        <button className="icon-btn ghost" onClick={onBack} aria-label="Back to planning"><ChevronLeft size={22} /></button>
        <h2>Selected time</h2>
        <span />
      </div>

      <section className="card summary">
        <span className="summary-icon"><Calendar size={24} /></span>
        <div>
          <div className="summary-date">{formatDate(span.startMs, benchTz)}</div>
          <div className="summary-time">{benchRange}</div>
          <div className={"summary-sub" + (allAwake ? " ok" : " warn")}>
            {durationText(span.endMs - span.startMs)} · {allAwake ? "everyone is awake" : `outside awake hours for ${[...outsideIds].length} ${outsideIds.size === 1 ? "person" : "people"}`}
          </div>
        </div>
      </section>

      <section className="block">
        <h2>Local times</h2>
        <div className="card list">
          {rows.map((r, i) => {
            const { text, hint } = personRange(span, r.tz, is24h, calendarDayOf(span.startMs, r.tz));
            return (
              <div className="local" key={r.id}>
                <Avatar name={r.name} index={i} size={44} />
                <div className="local-who">
                  <b>{r.name}</b>
                  <small>{r.city ?? cityName(r.tz)} · {tzLabel(span.startMs, r.tz)}</small>
                </div>
                <div className="local-when">
                  <b>{text}</b>
                  <small>
                    {formatDate(span.startMs, r.tz)}
                    {hint ? ` · ${hint}` : ""}
                    {outsideIds.has(r.id) && <em> · outside awake hours</em>}
                  </small>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card invite">
        <h2>Share this meeting</h2>
        <p className="muted">Everyone gets a page showing the time in their own timezone.</p>

        <div className="two">
          <label className="field">
            <span>Meeting name</span>
            <input value={title} maxLength={LIMITS.title} onChange={(e) => onTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>Your name (optional)</span>
            <input value={organizer} maxLength={LIMITS.name} onChange={(e) => onOrganizer(e.target.value)} placeholder="Shown on the invite" />
          </label>
        </div>

        <label className="field">
          <span>Email addresses (optional)</span>
          <div className="emails">
            {emails.map((e) => (
              <span className="email-chip" key={e}>
                {e}
                <button onClick={() => setEmails((cur) => cur.filter((x) => x !== e))} aria-label={`Remove ${e}`}><X size={12} /></button>
              </span>
            ))}
            <input
              value={draft}
              onChange={(e) => { setDraft(e.target.value); setEmailErr(""); }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addEmail(draft); }
                if (e.key === "Backspace" && !draft && emails.length) setEmails((c) => c.slice(0, -1));
              }}
              onBlur={() => draft.trim() && addEmail(draft)}
              placeholder={emails.length ? "Add another" : "emma@example.com"}
              inputMode="email"
              autoComplete="off"
            />
          </div>
        </label>
        {emailErr && <p className="form-msg err" role="alert">{emailErr}</p>}

        <label className="field">
          <span>Message (optional)</span>
          <textarea value={message} maxLength={LIMITS.message} rows={3} onChange={(e) => setMessage(e.target.value)} />
          <small className="counter">{message.length}/{LIMITS.message}</small>
        </label>

        <label className="toggle-row">
          <Calendar size={20} />
          <span>Add calendar buttons to the shared page</span>
          <span className="switch"><input type="checkbox" checked={calendar} onChange={(e) => setCalendar(e.target.checked)} /><i /></span>
        </label>

        <button className="btn primary big" onClick={send}>
          {emails.length || draft.trim() ? <><Mail size={18} /> Send by email</> : <><Send size={18} /> Share invite</>}
        </button>
        <p className="fine">
          Meetwell doesn't send email itself. This opens your email app, or your device's share sheet, with the invite ready.
        </p>

        <div className="row-actions">
          <button className="link-btn" onClick={() => copy(url, "Link copied.")}><Copy size={14} /> Copy link</button>
          <button className="link-btn" onClick={() => copy(inviteText(meeting, url, is24h), "Invite copied.")}><Copy size={14} /> Copy message</button>
          <button className="link-btn" onClick={() => downloadText("meeting.ics", buildIcs(meeting, url, is24h), "text/calendar")}><Download size={14} /> Add to my calendar</button>
          <a className="link-btn" href={url} target="_blank" rel="noopener noreferrer"><ArrowRight size={14} /> Preview shared page</a>
        </div>
        <p className="fine">The link holds the time, names and cities. Nothing is stored on a server.</p>
      </section>
    </div>
  );
}
