/** Semantic design tokens — single source of truth (KIT-0021). */
export type ColorTokens = {
  bg: string;
  bgMuted: string;
  fg: string;
  fgMuted: string;
  border: string;
  primary: string;
  primaryFg: string;
  danger: string;
  dangerFg: string;
  success: string;
  successFg: string;
  ring: string;
};

export type SpaceTokens = {
  1: string;
  2: string;
  3: string;
  4: string;
  6: string;
  8: string;
};

export type RadiusTokens = {
  sm: string;
  md: string;
  lg: string;
  full: string;
};

export type FontTokens = {
  sans: string;
  mono: string;
  sizeSm: string;
  sizeMd: string;
  sizeLg: string;
};

export type Theme = {
  name: string;
  color: ColorTokens;
  space: SpaceTokens;
  radius: RadiusTokens;
  font: FontTokens;
};
