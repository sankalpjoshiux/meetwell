import { useState, type FormEvent } from "react";
import { CITIES, findCity } from "../lib/cities";
import { isValidTz } from "../lib/time";
import { Plus } from "./Icons";

interface Props {
  onAdd: (name: string, tz: string) => void;
  full: boolean;
}

export default function AddPerson({ onAdd, full }: Props) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError("Enter a name.");
    const city = findCity(query);
    const tz = city?.tz ?? (query.includes("/") && isValidTz(query.trim()) ? query.trim() : null);
    if (!tz) return setError("Pick a city from the list, or type a zone like Asia/Tokyo.");
    onAdd(trimmed, tz);
    setName("");
    setQuery("");
    setError("");
  };

  return (
    <form className="card add" onSubmit={submit}>
      <div className="add-fields">
        <label className="field">
          <span>Name</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Mum" autoComplete="off" disabled={full} />
        </label>
        <label className="field grow">
          <span>City</span>
          <input list="meetwell-cities" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cities" autoComplete="off" disabled={full} />
        </label>
        <button className="btn primary" type="submit" disabled={full}>
          <Plus size={16} /> Add
        </button>
      </div>
      <datalist id="meetwell-cities">
        {CITIES.map((c) => (
          <option key={c.label} value={c.label} />
        ))}
      </datalist>
      <p className={"form-msg" + (error ? " err" : "")} role="status">
        {full ? "That's the limit of 12 people." : error}
      </p>
    </form>
  );
}
