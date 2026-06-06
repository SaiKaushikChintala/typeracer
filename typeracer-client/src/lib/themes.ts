import type { Colors } from "./types";

export const THEMES: Record<string, Colors> = {
  dark: {
    bg: "#323437",
    text: "#d1d0c5",
    muted: "#646669",
    accent: "#e2b714",
    error: "#da3333",
    card: "#2c2e31",
  },
  light: {
    bg: "#e1e1e3",
    text: "#323437",
    muted: "#aaaeb2",
    accent: "#e2b714",
    error: "#ca3434",
    card: "#d1d3d9",
  },
  nord: {
    bg: "#2e3440",
    text: "#d8dee9",
    muted: "#4c566a",
    accent: "#88c0d0",
    error: "#bf616a",
    card: "#3b4252",
  },
  cyber: {
    bg: "#0d0d1a",
    text: "#00ffcc",
    muted: "#2a2a4a",
    accent: "#ff00ff",
    error: "#ff4466",
    card: "#1a1a2e",
  },
  "rose-pine": {
    bg: "#191724",
    text: "#e0def4",
    muted: "#6e6a86",
    accent: "#eb6f92",
    error: "#eb6f92",
    card: "#1f1d2e",
  },
  solarized: {
    bg: "#002b36",
    text: "#839496",
    muted: "#586e75",
    accent: "#2aa198",
    error: "#dc322f",
    card: "#073642",
  },
};
