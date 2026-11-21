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

/**
 * Runtime TS fallback (default kit theme).
 * App-wide CSS comes from `pnpm generate:tokens`, which reads
 * `kitConfig.ui.activeTheme` and resolves project/ then kit themes (#76).
 * ui-lab demos keep using `exampleTheme` + `themeToTokenStyle` inline.
 */
export const activeTheme: Theme = defaultTheme;
