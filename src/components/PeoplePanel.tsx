import { useState, type FormEvent } from "react";
import { CITIES, cityName, findCity } from "../lib/cities";
import { isValidTz } from "../lib/time";
import type { Person } from "../lib/storage";
import Avatar, { AvatarStack } from "./Avatar";
import { ChevronDown, Link, Plus, X } from "./Icons";

interface Props {
  groupName: string;
  people: Person[];
  includeYou: boolean;
  me: string;
  max: number;
  onName: (v: string) => void;
  onAdd: (name: string, tz: string, city?: string) => void;
  onRemove: (id: string) => void;
  onIncludeYou: (v: boolean) => void;
  onCopyLink: () => void;
}

export default function PeoplePanel({ groupName, people, includeYou, me, max, onName, onAdd, onRemove, onIncludeYou, onCopyLink }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const total = people.length + (includeYou ? 1 : 0);
  const full = people.length >= max;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError("Enter a name.");
    const city = findCity(query);
    const tz = city?.tz ?? (query.includes("/") && isValidTz(query.trim()) ? query.trim() : null);
    if (!tz) return setError("Pick a city from the list, or type a zone like Asia/Tokyo.");
    onAdd(trimmed, tz, city?.name);
    setName("");
    setQuery("");
    setError("");
  };

  return (
    <section className="card people">
      <button className="people-head" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="people-body">
        <AvatarStack names={[...(includeYou ? ["You"] : []), ...people.map((p) => p.name)]} />
        <span className="people-title">
          <b>{groupName}</b>
          <small>{total} {total === 1 ? "person" : "people"} · tap to {open ? "close" : "edit"}</small>
        </span>
        <span className={"chev" + (open ? " up" : "")}><ChevronDown size={20} /></span>
      </button>

      {open && (
        <div id="people-body" className="people-body">
          <label className="field">
            <span>Group or meeting name</span>
            <input value={groupName} maxLength={80} onChange={(e) => onName(e.target.value)} placeholder="Weekly sync" />
          </label>

          <ul className="person-list">
            <li>
              <Avatar name="You" index={0} size={34} />
              <span className="pl-text"><b>You</b><small>{cityName(me)}</small></span>
              <label className="switch" aria-label="Include me">
                <input type="checkbox" checked={includeYou} onChange={(e) => onIncludeYou(e.target.checked)} />
                <i />
              </label>
            </li>
            {people.map((p, i) => (
              <li key={p.id}>
                <Avatar name={p.name} index={i + 1} size={34} />
                <span className="pl-text"><b>{p.name}</b><small>{p.city ?? cityName(p.tz)}</small></span>
                <button className="icon-btn ghost" onClick={() => onRemove(p.id)} aria-label={`Remove ${p.name}`}><X size={16} /></button>
              </li>
            ))}
          </ul>

          <form className="add-form" onSubmit={submit}>
            <label className="field">
              <span>Name</span>
              <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Priya" autoComplete="off" disabled={full} />
            </label>
            <label className="field grow">
              <span>City</span>
              <input list="meetwell-cities" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cities" autoComplete="off" disabled={full} />
            </label>
            <button className="btn primary" type="submit" disabled={full}><Plus size={16} /> Add</button>
            <datalist id="meetwell-cities">
              {CITIES.map((c) => <option key={c.label} value={c.label} />)}
            </datalist>
          </form>
          <p className={"form-msg" + (error ? " err" : "")} role="status">{full ? `That's the limit of ${max} people.` : error}</p>

          <button className="link-btn" onClick={onCopyLink} disabled={people.length === 0}>
            <Link size={14} /> Copy a link to this group
          </button>
        </div>
      )}
    </section>
  );
}
