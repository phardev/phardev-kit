import assert from "node:assert/strict";
import { test } from "node:test";
import { themeToCssVars } from "../../template/packages/ui/src/generate/to-css-vars.ts";
import { themeToNativeWind } from "../../template/packages/ui/src/generate/to-nativewind.ts";
import {
  activeTheme,
  defaultTheme,
  exampleTheme,
} from "../../template/packages/ui/src/tokens/index.ts";

test("active theme defaults to defaultTheme", () => {
  assert.equal(activeTheme.name, "default");
  assert.equal(activeTheme, defaultTheme);
});

test("example theme is a single-file brand swap", () => {
  assert.equal(exampleTheme.name, "example");
  assert.notEqual(exampleTheme.color.primary, defaultTheme.color.primary);
  assert.equal(exampleTheme.space[4], defaultTheme.space[4]);
});

test("example theme only overrides the primary family (not a dark theme)", () => {
  const allowed = new Set([
    "primary",
    "primaryHover",
    "primarySubtle",
    "primaryFg",
    "brandAccent",
    "ring",
  ]);
  for (const key of Object.keys(defaultTheme.color)) {
    if (allowed.has(key)) continue;
    assert.equal(
      exampleTheme.color[key],
      defaultTheme.color[key],
      `example must not override color.${key}`,
    );
  }
  assert.equal(exampleTheme.color.background, defaultTheme.color.background);
});

test("default theme uses Phardev oklch tokens and the monorepo vocabulary", () => {
  assert.equal(defaultTheme.color.primary, "oklch(0.467 0.078 149)");
  for (const key of [
    "background",
    "backgroundSubtle",
    "surface",
    "foreground",
    "foregroundMuted",
    "primaryHover",
    "primarySubtle",
    "brandAccent",
    "successMuted",
    "warningMuted",
    "destructiveMuted",
    "infoMuted",
    "overlay",
  ]) {
    assert.ok(key in defaultTheme.color, `missing color.${key}`);
  }
  assert.equal(defaultTheme.radius.md, "8px");
  assert.match(defaultTheme.font.sans, /--font-geist-sans/);
});

test("themeToCssVars emits --token-* variables (not circular @theme names)", () => {
  const css = themeToCssVars(defaultTheme);
  assert.match(css, /--token-color-primary:/);
  assert.match(css, /--token-space-4:/);
  assert.match(css, /--token-radius-md:/);
  assert.match(css, /--token-font-sans:/);
  assert.doesNotMatch(css, /--color-primary:/);
  assert.ok(css.includes(`--token-color-primary: ${defaultTheme.color.primary};`));
  assert.match(css, /--token-motion-fast:\s*150ms/);
});

test("styles.css maps theme utilities to --token-* (no circular self-ref)", async () => {
  const { readFileSync } = await import("node:fs");
  const { join, dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
  const styles = readFileSync(
    join(root, "template/packages/ui/src/css/styles.css"),
    "utf8",
  );
  assert.match(styles, /--color-primary:\s*var\(--token-color-primary\)/);
  assert.match(
    styles,
    /--color-background:\s*var\(--token-color-background\)/,
  );
  assert.match(
    styles,
    /--color-foreground-muted:\s*var\(--token-color-foreground-muted\)/,
  );
  assert.doesNotMatch(
    styles,
    /--color-background:\s*var\(--color-background\)/,
  );
  assert.doesNotMatch(styles, /--color-primary:\s*var\(--color-primary\)/);
});

test("themeToNativeWind is stubbed for v1.1", () => {
  assert.throws(() => themeToNativeWind(defaultTheme), /v1\.1/);
});
