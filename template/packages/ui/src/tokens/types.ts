/** Semantic design tokens — single source of truth (KIT-0021). */
export type ColorTokens = {
  background: string;
  backgroundSubtle: string;
  surface: string;
  border: string;
  foreground: string;
  foregroundMuted: string;
  primary: string;
  primaryHover: string;
  primarySubtle: string;
  primaryFg: string;
  brandAccent: string;
  success: string;
  successMuted: string;
  warning: string;
  warningMuted: string;
  destructive: string;
  destructiveMuted: string;
  info: string;
  infoMuted: string;
  ring: string;
  overlay: string;
};

/** 4px scale expressed as rem. */
export type SpaceTokens = {
  1: string;
  2: string;
  3: string;
  4: string;
  5: string;
  6: string;
  8: string;
  10: string;
  12: string;
  16: string;
};

export type RadiusTokens = {
  sm: string;
  md: string;
  lg: string;
  xl: string;
  "2xl": string;
  full: string;
};

export type FontTokens = {
  sans: string;
  mono: string;
  sizeSm: string;
  sizeMd: string;
  sizeLg: string;
};

/** Motion durations (CSS transitions only — no JS animation library). */
export type MotionTokens = {
  fast: string;
  normal: string;
};

export type Theme = {
  name: string;
  color: ColorTokens;
  space: SpaceTokens;
  radius: RadiusTokens;
  font: FontTokens;
  motion: MotionTokens;
};
