/**
 * Terminal colour schemes. The CSS custom properties and the 3D scene are both
 * driven from this one table, so they can never drift apart.
 */
export const ACCENTS = {
  green: { label: "Matrix green", primary: "#39ff88", secondary: "#00e5ff" },
  amber: { label: "Retro amber", primary: "#ffb000", secondary: "#ff6b35" },
  cyan: { label: "Ice cyan", primary: "#22d3ee", secondary: "#a78bfa" },
};

export const DEFAULT_ACCENT = "green";
const STORAGE_KEY = "portfolio:accent";

const toRgb = (hex) => {
  const value = parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
};

export const readStoredAccent = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored && ACCENTS[stored] ? stored : DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
};

/** Push a scheme into the CSS custom properties on <html> and remember it. */
export const applyAccent = (name) => {
  const accent = ACCENTS[name] || ACCENTS[DEFAULT_ACCENT];
  const root = document.documentElement.style;
  root.setProperty("--accent", accent.primary);
  root.setProperty("--accent-rgb", toRgb(accent.primary));
  root.setProperty("--accent-2", accent.secondary);
  root.setProperty("--accent-2-rgb", toRgb(accent.secondary));
  try {
    window.localStorage.setItem(STORAGE_KEY, name);
  } catch {
    // Private mode or storage disabled: the choice just won't persist.
  }
};
