import type { Theme } from "../types.ts";

/** Default Phardev theme — swap file to rebrand (KIT-0021). */
export const defaultTheme = {
  name: "default",
  color: {
    bg: "#f7f5f0",
    bgMuted: "#ebe6dc",
    fg: "#1c1917",
    fgMuted: "#57534e",
    border: "#d6d3d1",
    primary: "#0f766e",
    primaryFg: "#f0fdfa",
    danger: "#b91c1c",
    dangerFg: "#fef2f2",
    success: "#15803d",
    successFg: "#f0fdf4",
    ring: "#0d9488",
  },
  space: {
    1: "0.25rem",
    2: "0.5rem",
    3: "0.75rem",
    4: "1rem",
    6: "1.5rem",
    8: "2rem",
  },
  radius: {
    sm: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
    full: "9999px",
  },
  font: {
    sans: '"Source Sans 3", "Segoe UI", sans-serif',
    mono: '"IBM Plex Mono", ui-monospace, monospace',
    sizeSm: "0.875rem",
    sizeMd: "1rem",
    sizeLg: "1.125rem",
  },
} as const satisfies Theme;
