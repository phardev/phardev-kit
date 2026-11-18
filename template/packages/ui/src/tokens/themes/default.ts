import type { Theme } from "../types.ts";

/**
 * Default Phardev theme (oklch) — aligned with monorepo foundation + theme-phardev.
 * v1.1 « tactile et aéré » : page gris froid, surfaces blanches, rayons 10–24.
 * Swap file to rebrand (KIT-0021).
 */
export const defaultTheme = {
  name: "default",
  color: {
    background: "oklch(0.962 0.005 250)",
    backgroundSubtle: "oklch(0.935 0.009 250)",
    surface: "oklch(1 0 0)",
    border: "oklch(0.88 0.012 240)",
    foreground: "oklch(0.13 0 0)",
    foregroundMuted: "oklch(0.44 0 0)",
    primary: "oklch(0.467 0.078 149)",
    primaryHover: "oklch(0.395 0.072 149)",
    primarySubtle: "oklch(0.865 0.066 147)",
    primaryFg: "oklch(0.99 0 0)",
    brandAccent: "oklch(0.802 0.113 84)",
    success: "oklch(0.57 0.17 145)",
    successMuted: "oklch(0.95 0.04 145)",
    warning: "oklch(0.72 0.15 75)",
    warningMuted: "oklch(0.97 0.04 75)",
    destructive: "oklch(0.52 0.22 25)",
    destructiveMuted: "oklch(0.96 0.03 25)",
    info: "oklch(0.55 0.12 240)",
    infoMuted: "oklch(0.94 0.04 240)",
    ring: "oklch(0.467 0.078 149 / 0.5)",
    overlay: "oklch(0.13 0 0 / 0.15)",
  },
  space: {
    1: "0.25rem",
    2: "0.5rem",
    3: "0.75rem",
    4: "1rem",
    5: "1.25rem",
    6: "1.5rem",
    8: "2rem",
    10: "2.5rem",
    12: "3rem",
    16: "4rem",
  },
  radius: {
    sm: "10px",
    md: "14px",
    lg: "16px",
    xl: "20px",
    "2xl": "24px",
    full: "9999px",
  },
  font: {
    // --font-geist-* are defined by next/font classes on <html> (apps/web layout).
    sans: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
    mono: "var(--font-geist-mono), ui-monospace, monospace",
    sizeSm: "0.875rem",
    sizeMd: "1rem",
    sizeLg: "1.125rem",
  },
  motion: {
    fast: "150ms",
    normal: "200ms",
  },
} as const satisfies Theme;
