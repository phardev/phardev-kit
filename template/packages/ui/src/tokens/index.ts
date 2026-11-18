export type {
  ColorTokens,
  FontTokens,
  RadiusTokens,
  SpaceTokens,
  Theme,
} from "./types.ts";
export { defaultTheme } from "./themes/default.ts";
export { exampleTheme } from "./themes/example.ts";

import { defaultTheme } from "./themes/default.ts";
import type { Theme } from "./types.ts";

/** Active theme for CSS generation — change import to switch brand. */
export const activeTheme: Theme = defaultTheme;
