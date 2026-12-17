import { useState } from "react";
import { downloadText, durationText, nativeShare } from "../lib/browser";
import { cityName } from "../lib/cities";
import { buildIcs, inviteText, LIMITS, looksLikeEmail, mailtoUrl, meetingUrl, type Meeting } from "../lib/meeting";
import { calendarDayOf } from "../lib/meetingDay";
import { joinNames, personRange, type Row, type Span } from "../lib/summary";
import { formatDate, tzLabel } from "../lib/time";
import Avatar from "./Avatar";
import { ArrowRight, Calendar, ChevronLeft, Copy, Download, Link, Mail, Send, X } from "./Icons";

interface Props {
  embedded: boolean; // desktop side panel: no back button, form tucked behind "Edit"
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

export default function SelectedView({ embedded, rows, span, benchTz, is24h, outsideIds, title, organizer, onTitle, onOrganizer, onBack, copy, say }: Props) {
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [calendar, setCalendar] = useState(true);
  const [emails, setEmails] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const [editing, setEditing] = useState(!embedded);
  const canShare = typeof navigator.share === "function";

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
  const text = inviteText(meeting, url, is24h);
  const benchRange = personRange(span, benchTz, is24h, calendarDayOf(span.startMs, benchTz)).text;
  const outsideNames = rows.filter((r) => outsideIds.has(r.id)).map((r) => r.name);
  const allAwake = outsideNames.length === 0;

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
  const pendingEmails = () => draft.trim().split(/[\s,;]+/).filter(Boolean).map((p) => p.toLowerCase());

  const primary = async () => {
    let list = emails;
    if (draft.trim()) {
      if (!addEmail(draft)) return;
      list = [...new Set([...emails, ...pendingEmails()])];
    }
    if (list.length > 0) {
      window.location.href = mailtoUrl(meeting, url, is24h, list);
      say("Opening your email app with the invite ready.");
      return;
    }
    if (canShare && (await nativeShare({ title: meeting.title, text, url }))) return;
    copy(text, "Invite copied. Paste it into any chat or email.");
  };
  const hasEmails = emails.length > 0 || draft.trim().length > 0;
  const primaryLabel = hasEmails ? <><Mail size={18} /> Send by email</> : canShare ? <><Send size={18} /> Share invite</> : <><Copy size={18} /> Copy invite</>;

  return (
    <div className={embedded ? "side-inner" : "stack"}>
      {embedded ? (
        <div className="side-head">
          <h2>Selected time</h2>
          <button className="link-btn" onClick={() => setEditing((e) => !e)}>{editing ? "Done" : "Edit"}</button>
        </div>
      ) : (
        <div className="subhead">
          <button className="icon-btn ghost" onClick={onBack} aria-label="Back to planning"><ChevronLeft size={22} /></button>
          <h2>Selected time</h2>
          <span />
        </div>
      )}

      <section className="summary">
        <span className="summary-icon"><Calendar size={22} /></span>
        <div>
          <div className="summary-date">{formatDate(span.startMs, benchTz)}</div>
          <div className="summary-time">{benchRange}</div>
          <div className={"summary-sub" + (allAwake ? " ok" : " warn")}>
            {durationText(span.endMs - span.startMs)} · {allAwake ? "everyone is awake" : `${outsideNames.length} ${outsideNames.length === 1 ? "person" : "people"} outside awake hours`}
          </div>
        </div>
      </section>

      {!allAwake && (
        <div className="status warn" role="status">
          <b>{joinNames(outsideNames)} might not be available.</b> This time is outside their awake hours. You can still share it.
        </div>
      )}

      <section className="block">
        <h3 className="list-title">Local times for your group</h3>
        <div className="list">
          {rows.map((r, i) => {
            const { text: when, hint } = personRange(span, r.tz, is24h, calendarDayOf(span.startMs, r.tz));
            const out = outsideIds.has(r.id);
            return (
              <div className="local" key={r.id}>
                <Avatar name={r.name} index={i} size={embedded ? 40 : 44} />
                <div className="local-who">
                  <b><i className={"dot " + (out ? "warn" : "ok")} aria-hidden="true" />{r.name}</b>
                  <small>{r.city ?? cityName(r.tz)}{!embedded && ` · ${tzLabel(span.startMs, r.tz)}`}</small>
                </div>
                <div className="local-when">
                  <small>{formatDate(span.startMs, r.tz)}{hint ? ` · ${hint}` : ""}</small>
                  <b>{when}</b>
                  {out && <small className="warn-text">Outside awake hours</small>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {editing && (
        <section className="form-block">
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
        </section>
      )}

      <div className="actions">
        <button className="btn primary big" onClick={primary}>{primaryLabel}</button>
        <button className="btn big" onClick={() => copy(url, "Link copied.")}><Link size={18} /> Share link</button>
        <p className="fine">Includes the meeting time in everyone's local timezone. Meetwell doesn't send email itself: this opens your email app or share sheet.</p>
        <div className="row-actions">
          <button className="link-btn" onClick={() => copy(text, "Invite copied.")}><Copy size={14} /> Copy message</button>
          <button className="link-btn" onClick={() => downloadText("meeting.ics", buildIcs(meeting, url, is24h), "text/calendar")}><Download size={14} /> Add to my calendar</button>
          <a className="link-btn" href={url} target="_blank" rel="noopener noreferrer"><ArrowRight size={14} /> Preview shared page</a>
        </div>
      </div>
    </div>
  );
}
