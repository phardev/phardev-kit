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

test("example theme only overrides primary* (refuse toute autre surcharge)", () => {
  const allowed = new Set([
    "primary",
    "primaryHover",
    "primarySubtle",
    "primaryFg",
  ]);
  const diffs = Object.keys(defaultTheme.color).filter(
    (key) => exampleTheme.color[key] !== defaultTheme.color[key],
  );
  assert.ok(diffs.includes("primary"), "example must change primary");
  for (const key of diffs) {
    assert.ok(
      allowed.has(key),
      `example must not override color.${key} (hors primary*)`,
    );
  }
  assert.equal(exampleTheme.color.ring, defaultTheme.color.ring);
  assert.equal(exampleTheme.color.brandAccent, defaultTheme.color.brandAccent);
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
  // v1.1 « tactile et aéré » radius scale (10 / 14 / 16 / 20 / 24 / full).
  assert.deepEqual(defaultTheme.radius, {
    sm: "10px",
    md: "14px",
    lg: "16px",
    xl: "20px",
    "2xl": "24px",
    full: "9999px",
  });
  assert.match(defaultTheme.font.sans, /--font-geist-sans/);
});

test("themeToCssVars emits --token-* variables (not circular @theme names)", () => {
  const css = themeToCssVars(defaultTheme);
  assert.match(css, /--token-color-primary:/);
  assert.match(css, /--token-space-4:/);
  assert.match(css, /--token-radius-md:\s*14px/);
  assert.match(css, /--token-radius-2xl:\s*24px/);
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

test("v1.1: Phardev primary palette unchanged; page gray / surface white", () => {
  assert.equal(defaultTheme.color.primary, "oklch(0.467 0.078 149)");
  assert.equal(defaultTheme.color.primaryHover, "oklch(0.395 0.072 149)");
  assert.equal(defaultTheme.color.primarySubtle, "oklch(0.865 0.066 147)");
  assert.equal(defaultTheme.color.primaryFg, "oklch(0.99 0 0)");
  assert.equal(defaultTheme.color.brandAccent, "oklch(0.802 0.113 84)");
  assert.equal(defaultTheme.color.surface, "oklch(1 0 0)");
  assert.notEqual(defaultTheme.color.background, defaultTheme.color.surface);
  assert.notEqual(defaultTheme.color.backgroundSubtle, defaultTheme.color.background);
});

test("v1.1: styles.css exposes radius-2xl, soft shadows, strong ease-out, page grid", async () => {
  const { readFileSync } = await import("node:fs");
  const { join, dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
  const styles = readFileSync(
    join(root, "template/packages/ui/src/css/styles.css"),
    "utf8",
  );
  const motion = readFileSync(
    join(root, "template/packages/ui/src/css/motion.css"),
    "utf8",
  );
  assert.match(styles, /--radius-2xl:\s*var\(--token-radius-2xl\)/);
  for (const size of ["sm", "md", "lg"]) {
    assert.match(styles, new RegExp(`--token-shadow-${size}:`));
    assert.match(styles, new RegExp(`--shadow-${size}:\\s*var\\(--token-shadow-${size}\\)`));
  }
  assert.match(styles, /--token-ease-out:\s*cubic-bezier\(0\.23, 1, 0\.32, 1\)/);
  assert.match(styles, /--token-press-scale:\s*0\.97/);
  assert.match(styles, /\.ui-page-grid\s*\{/);
  assert.match(motion, /var\(--token-ease-out\)/);
});

test("v1.1: composants utilisent --token-press-scale (pas scale-[0.97])", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const { join, dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
  const dir = join(root, "template/packages/ui/src/components");
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".tsx")) continue;
    const src = readFileSync(join(dir, name), "utf8");
    assert.doesNotMatch(
      src,
      /scale-\[\s*0\.97\s*\]/,
      `${name} must use active:scale-(--token-press-scale)`,
    );
  }
});

test("themeToNativeWind is stubbed for v1.1", () => {
  assert.throws(() => themeToNativeWind(defaultTheme), /v1\.1/);
});
