import type { Theme } from "../types.ts";
import { defaultTheme } from "./default.ts";

/** Example client theme — one file = one brand (KIT-0021). */
export const exampleTheme = {
  ...defaultTheme,
  name: "example",
  color: {
    ...defaultTheme.color,
    bg: "#0b1220",
    bgMuted: "#152033",
    fg: "#e2e8f0",
    fgMuted: "#94a3b8",
    border: "#334155",
    primary: "#f59e0b",
    primaryFg: "#1c1917",
    danger: "#f87171",
    dangerFg: "#450a0a",
    success: "#4ade80",
    successFg: "#052e16",
    ring: "#fbbf24",
  },
} as const satisfies Theme;
