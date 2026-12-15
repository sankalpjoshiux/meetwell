import { AVATAR_COUNT } from "../lib/theme";

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function Avatar({ name, index, size = 40 }: { name: string; index: number; size?: number }) {
  const i = index % AVATAR_COUNT;
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: `var(--av-${i}-bg)`, color: `var(--av-${i}-fg)` }}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 5 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <span className="avatar-stack">
      {shown.map((n, i) => (
        <Avatar key={i} name={n} index={i} size={36} />
      ))}
      {extra > 0 && <span className="avatar more">+{extra}</span>}
    </span>
  );
}
