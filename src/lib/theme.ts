// One token object per mode. CSS reads these as variables, so no color lives anywhere else.
// Time-of-day block colors are data, not chrome: they stay the same in both modes.

export type ThemeMode = "light" | "dark";

export interface ThemeTokens {
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  text: string;
  textRgb: string;
  inputBg: string;
  inputBorder: string;
  optionBg: string;
  optionText: string;
  buttonBg: string;
  buttonText: string;
  accentBlue: string;
  accentBlueBorder: string;
  accentTeal: string;
  accentTealBg: string;
  accentTealBorder: string;
  accentAmber: string;
  accentAmberBorder: string;
  iconClock: string;
  iconSparkle: string;
  goodOutline: string;
  focusRing: string;
  name0: string;
  name1: string;
  name2: string;
  name3: string;
  name4: string;
}

export const THEME: Record<ThemeMode, ThemeTokens> = {
  light: {
    pageBg: "radial-gradient(circle at 50% -10%, rgba(120,120,255,0.10), transparent 55%), #F5F5F7",
    cardBg: "linear-gradient(180deg, rgba(255,255,255,0.75), rgba(255,255,255,0.55))",
    cardBorder: "rgba(0,0,0,0.06)",
    cardShadow: "0 1px 0 rgba(255,255,255,0.7) inset, 0 8px 24px rgba(0,0,0,0.08)",
    text: "#1D1D1F",
    textRgb: "29,29,31",
    inputBg: "rgba(255,255,255,0.6)",
    inputBorder: "rgba(0,0,0,0.12)",
    optionBg: "#FFFFFF",
    optionText: "#1D1D1F",
    buttonBg: "#1D1D1F",
    buttonText: "#FFFFFF",
    accentBlue: "#0A6FDB",
    accentBlueBorder: "rgba(10,111,219,0.28)",
    accentTeal: "#0B7F69",
    accentTealBg: "rgba(15,156,130,0.10)",
    accentTealBorder: "rgba(15,156,130,0.28)",
    accentAmber: "#8A6212",
    accentAmberBorder: "rgba(169,121,31,0.26)",
    iconClock: "#5B6EF5",
    iconSparkle: "#A9791F",
    goodOutline: "#1D1D1F",
    focusRing: "rgba(10,111,219,0.55)",
    name0: "#4A5CE0",
    name1: "#0B7F69",
    name2: "#B23E7A",
    name3: "#8A6212",
    name4: "#6A48E8",
  },
  dark: {
    pageBg: "radial-gradient(circle at 50% -10%, rgba(120,120,255,0.16), transparent 50%), #0A0A0D",
    cardBg: "linear-gradient(180deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))",
    cardBorder: "rgba(255,255,255,0.09)",
    cardShadow: "0 1px 0 rgba(255,255,255,0.06) inset, 0 8px 30px rgba(0,0,0,0.4)",
    text: "#F5F5F7",
    textRgb: "245,245,247",
    inputBg: "rgba(255,255,255,0.05)",
    inputBorder: "rgba(255,255,255,0.14)",
    optionBg: "#1C1C22",
    optionText: "#F5F5F7",
    buttonBg: "#FFFFFF",
    buttonText: "#0A0A0D",
    accentBlue: "#6FB8FF",
    accentBlueBorder: "rgba(111,184,255,0.32)",
    accentTeal: "#7CE0C6",
    accentTealBg: "rgba(124,224,198,0.12)",
    accentTealBorder: "rgba(124,224,198,0.25)",
    accentAmber: "#E0BC7C",
    accentAmberBorder: "rgba(224,188,124,0.25)",
    iconClock: "#A9B0FF",
    iconSparkle: "#E0BC7C",
    goodOutline: "#F5F5F7",
    focusRing: "rgba(111,184,255,0.7)",
    name0: "#9AA7FF",
    name1: "#7CE0C6",
    name2: "#F3A6D6",
    name3: "#FFD08A",
    name4: "#B7A6FF",
  },
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()).replace(/(\d+)/, "-$1");

export function themeVars(mode: ThemeMode): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(THEME[mode])) vars[`--${kebab(k)}`] = v;
  return vars;
}

export function nameColor(index: number): string {
  return `var(--name-${index % 5})`;
}

// Time-of-day block colors, shared by both modes.
export const PERIOD_COLORS = {
  day: { bg: "#D9B47C", ink: "#3E2E12" },
  edge: { bg: "#C68B78", ink: "#33170D" },
  night: { bg: "#585B80", ink: "#EDEBF5" },
} as const;
