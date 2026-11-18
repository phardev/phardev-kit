import type { CSSProperties } from "react";
import type { Theme } from "../tokens/types.ts";

function kebab(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

/** Inline style overrides for `--token-*` (e.g. example theme panel on /ui-lab). */
export function themeToTokenStyle(theme: Theme): CSSProperties {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(theme.color)) {
    vars[`--token-color-${kebab(k)}`] = v;
  }
  for (const [k, v] of Object.entries(theme.space)) {
    vars[`--token-space-${k}`] = v;
  }
  for (const [k, v] of Object.entries(theme.radius)) {
    vars[`--token-radius-${k}`] = v;
  }
  for (const [k, v] of Object.entries(theme.font)) {
    vars[`--token-font-${kebab(k)}`] = v;
  }
  for (const [k, v] of Object.entries(theme.motion)) {
    vars[`--token-motion-${kebab(k)}`] = v;
  }
  return vars as CSSProperties;
}
