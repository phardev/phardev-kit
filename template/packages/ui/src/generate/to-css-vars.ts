import type { Theme } from "../tokens/types.ts";

function kebab(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

/**
 * Flatten a theme into CSS custom properties under :root.
 * Uses `--token-*` names so `@theme inline` can map utilities without
 * circular self-references (`--color-bg: var(--color-bg)`).
 */
export function themeToCssVars(theme: Theme): string {
  const lines: string[] = [
    `/* Generated from theme "${theme.name}" — do not edit by hand. */`,
    ":root {",
  ];
  for (const [k, v] of Object.entries(theme.color)) {
    lines.push(`  --token-color-${kebab(k)}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.space)) {
    lines.push(`  --token-space-${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.radius)) {
    lines.push(`  --token-radius-${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.font)) {
    lines.push(`  --token-font-${kebab(k)}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.motion)) {
    lines.push(`  --token-motion-${kebab(k)}: ${v};`);
  }
  lines.push("}");
  return `${lines.join("\n")}\n`;
}
