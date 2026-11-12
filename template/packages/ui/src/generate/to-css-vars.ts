import type { Theme } from "../tokens/types.ts";

function kebab(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

/** Flatten a theme into CSS custom properties under :root. */
export function themeToCssVars(theme: Theme): string {
  const lines: string[] = [
    `/* Generated from theme "${theme.name}" — do not edit by hand. */`,
    ":root {",
  ];
  for (const [k, v] of Object.entries(theme.color)) {
    lines.push(`  --color-${kebab(k)}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.space)) {
    lines.push(`  --space-${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.radius)) {
    lines.push(`  --radius-${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(theme.font)) {
    lines.push(`  --font-${kebab(k)}: ${v};`);
  }
  lines.push("}");
  return `${lines.join("\n")}\n`;
}
