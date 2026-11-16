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
  assert.notEqual(exampleTheme.color.bg, defaultTheme.color.bg);
  assert.equal(exampleTheme.space[4], defaultTheme.space[4]);
});

test("themeToCssVars emits --token-* variables (not circular @theme names)", () => {
  const css = themeToCssVars(defaultTheme);
  assert.match(css, /--token-color-primary:/);
  assert.match(css, /--token-space-4:/);
  assert.match(css, /--token-radius-md:/);
  assert.match(css, /--token-font-sans:/);
  assert.doesNotMatch(css, /--color-primary:/);
  assert.match(css, new RegExp(defaultTheme.color.primary.replace("#", "\\#")));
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
  assert.match(styles, /--color-bg:\s*var\(--token-color-bg\)/);
  assert.doesNotMatch(styles, /--color-bg:\s*var\(--color-bg\)/);
  assert.doesNotMatch(styles, /--color-primary:\s*var\(--color-primary\)/);
});

test("themeToNativeWind is stubbed for v1.1", () => {
  assert.throws(() => themeToNativeWind(defaultTheme), /v1\.1/);
});
