// One token map per mode. CSS reads these as variables, so no color lives anywhere else.
// Palette follows the design reference: white surfaces, one bright blue, soft green for "awake".

export type ThemeMode = "light" | "dark";
type Tokens = Record<string, string>;

const AVATARS_LIGHT: [string, string][] = [
  ["#E8EEFF", "#2F5BEA"], // blue
  ["#FFF0E3", "#D9730D"], // orange
  ["#E3F5EC", "#1E8E5A"], // green
  ["#F1E9FF", "#7B3FE4"], // purple
  ["#FFE8F0", "#D6336C"], // pink
  ["#E1F4F8", "#0E7C94"], // teal
  ["#FFF6D6", "#A67A00"], // gold
  ["#ECEFF4", "#475569"], // slate
];
const AVATARS_DARK: [string, string][] = [
  ["rgba(91,140,255,.18)", "#9DB8FF"],
  ["rgba(255,159,67,.16)", "#FFB36B"],
  ["rgba(72,199,142,.16)", "#7FDDB0"],
  ["rgba(168,123,255,.18)", "#C4A6FF"],
  ["rgba(255,107,159,.16)", "#FF9DBF"],
  ["rgba(56,189,217,.16)", "#7DD6E8"],
  ["rgba(250,204,21,.14)", "#F5D76E"],
  ["rgba(148,163,184,.16)", "#B5C0D0"],
];

function avatarTokens(list: [string, string][]): Tokens {
  const t: Tokens = {};
  list.forEach(([bg, fg], i) => {
    t[`--av-${i}-bg`] = bg;
    t[`--av-${i}-fg`] = fg;
  });
  return t;
}

export const THEME: Record<ThemeMode, Tokens> = {
  light: {
    "--page-bg": "#F7F8FB",
    "--page-glow": "radial-gradient(60% 40% at 50% -5%, rgba(31,94,255,.08), transparent 70%)",
    "--surface": "#FFFFFF",
    "--surface-2": "#F4F6FA",
    "--border": "#E8EBF1",
    "--shadow": "0 1px 2px rgba(16,24,40,.04), 0 8px 24px rgba(16,24,40,.06)",
    "--text": "#0E1320",
    "--text-rgb": "14,19,32",
    "--primary": "#1F5EFF",
    "--primary-2": "#4B82FF",
    "--primary-text": "#FFFFFF",
    "--primary-soft": "#E8EFFF",
    "--primary-border": "rgba(31,94,255,.45)",
    "--primary-glow": "0 6px 20px rgba(31,94,255,.28)",
    "--band": "rgba(31,94,255,.09)",
    "--awake": "#A9D9A4",
    "--asleep": "#EDEFF3",
    "--ok": "#16794C",
    "--ok-soft": "#E3F5EC",
    "--warn": "#B45309",
    "--warn-soft": "#FFF1DD",
    "--danger": "#C0392B",
    "--field": "#FFFFFF",
    "--focus": "rgba(31,94,255,.5)",
    "--toast-bg": "#0E1320",
    "--toast-text": "#FFFFFF",
    ...avatarTokens(AVATARS_LIGHT),
  },
  dark: {
    "--page-bg": "#080A0F",
    "--page-glow": "radial-gradient(60% 40% at 50% -5%, rgba(91,140,255,.16), transparent 70%)",
    "--surface": "#12151C",
    "--surface-2": "#181C25",
    "--border": "rgba(255,255,255,.08)",
    "--shadow": "0 1px 0 rgba(255,255,255,.04) inset, 0 10px 30px rgba(0,0,0,.45)",
    "--text": "#F3F5F9",
    "--text-rgb": "243,245,249",
    "--primary": "#5B8CFF",
    "--primary-2": "#7FA6FF",
    "--primary-text": "#06091A",
    "--primary-soft": "rgba(91,140,255,.16)",
    "--primary-border": "rgba(127,166,255,.55)",
    "--primary-glow": "0 6px 24px rgba(91,140,255,.35)",
    "--band": "rgba(91,140,255,.16)",
    "--awake": "#4E9A68",
    "--asleep": "rgba(255,255,255,.07)",
    "--ok": "#7FDDB0",
    "--ok-soft": "rgba(72,199,142,.14)",
    "--warn": "#F5B861",
    "--warn-soft": "rgba(245,184,97,.14)",
    "--danger": "#FF8A7A",
    "--field": "rgba(255,255,255,.04)",
    "--focus": "rgba(127,166,255,.65)",
    "--toast-bg": "#F3F5F9",
    "--toast-text": "#0E1320",
    ...avatarTokens(AVATARS_DARK),
  },
};

export const AVATAR_COUNT = AVATARS_LIGHT.length;

export function themeVars(mode: ThemeMode): Tokens {
  return THEME[mode];
}

export const themeColor = (mode: ThemeMode) => THEME[mode]["--page-bg"];
