// Theme + display settings helpers. Dark is the default theme.
// The same logic runs pre-paint from an inline script in __root.tsx.

export type Theme = "dark" | "light";

export interface DisplaySettings {
  textScale: number; // 0.9 – 1.3
  highContrast: boolean;
  reduceMotion: boolean;
}

const THEME_KEY = "voxnova-theme";
const SETTINGS_KEY = "voxnova-display";

export function getTheme(): Theme {
  if (typeof localStorage === "undefined") return "dark";
  return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  localStorage.setItem(THEME_KEY, theme);
}

export function getDisplaySettings(): DisplaySettings {
  const fallback: DisplaySettings = { textScale: 1, highContrast: false, reduceMotion: false };
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    return {
      textScale: typeof parsed.textScale === "number" ? Math.min(1.3, Math.max(0.9, parsed.textScale)) : 1,
      highContrast: parsed.highContrast === true,
      reduceMotion: parsed.reduceMotion === true,
    };
  } catch {
    return fallback;
  }
}

export function applyDisplaySettings(s: DisplaySettings) {
  const root = document.documentElement;
  root.style.setProperty("--text-scale", String(s.textScale));
  root.classList.toggle("high-contrast", s.highContrast);
  root.classList.toggle("reduce-motion", s.reduceMotion);
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

// Voice choice persistence (shared between Studio, Voices and Dashboard)
export interface VoiceChoice {
  mode: "default" | "personal";
  name?: string;
  voiceId?: string;
}
const VOICE_KEY = "voxnova-voice";

export function getVoiceChoice(): VoiceChoice {
  if (typeof localStorage === "undefined") return { mode: "default" };
  try {
    const raw = localStorage.getItem(VOICE_KEY);
    return raw ? (JSON.parse(raw) as VoiceChoice) : { mode: "default" };
  } catch {
    return { mode: "default" };
  }
}

export function setVoiceChoice(v: VoiceChoice) {
  localStorage.setItem(VOICE_KEY, JSON.stringify(v));
}
