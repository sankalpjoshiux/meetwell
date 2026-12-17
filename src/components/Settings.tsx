import { useEffect, useRef, useState } from "react";
import type { ThemeMode } from "../lib/theme";
import { Gear, Moon, Sun } from "./Icons";

interface Props {
  theme: ThemeMode;
  is24h: boolean;
  onTheme: (t: ThemeMode) => void;
  on24h: (v: boolean) => void;
}

export default function Settings({ theme, is24h, onTheme, on24h }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div className="settings" ref={box}>
      <button className="icon-btn round" onClick={() => setOpen((o) => !o)} aria-label="Settings" aria-expanded={open}>
        <Gear />
      </button>
      {open && (
        <div className="card popover" role="dialog" aria-label="Settings">
          <div className="eyebrow">Appearance</div>
          <div className="seg">
            <button className={theme === "light" ? "on" : ""} onClick={() => onTheme("light")}><Sun size={14} /> Light</button>
            <button className={theme === "dark" ? "on" : ""} onClick={() => onTheme("dark")}><Moon size={14} /> Dark</button>
          </div>
          <div className="eyebrow">Clock</div>
          <div className="seg">
            <button className={!is24h ? "on" : ""} onClick={() => on24h(false)}>12-hour</button>
            <button className={is24h ? "on" : ""} onClick={() => on24h(true)}>24-hour</button>
          </div>
        </div>
      )}
    </div>
  );
}
