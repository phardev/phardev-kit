import type { Theme } from "../types.ts";
import { defaultTheme } from "./default.ts";

/**
 * Example client theme — one file = one brand (KIT-0021).
 * Only overrides the primary* family (not ring / brandAccent / surfaces).
 */
export const exampleTheme = {
  ...defaultTheme,
  name: "example",
  color: {
    ...defaultTheme.color,
    primary: "oklch(0.45 0.12 250)",
    primaryHover: "oklch(0.38 0.11 250)",
    primarySubtle: "oklch(0.9 0.05 250)",
    primaryFg: "oklch(0.99 0 0)",
  },
} as const satisfies Theme;
