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

test("themeToCssVars emits semantic CSS variables", () => {
  const css = themeToCssVars(defaultTheme);
  assert.match(css, /--color-primary:/);
  assert.match(css, /--space-4:/);
  assert.match(css, /--radius-md:/);
  assert.match(css, /--font-sans:/);
  assert.match(css, new RegExp(defaultTheme.color.primary.replace("#", "\\#")));
});

test("themeToNativeWind is stubbed for v1.1", () => {
  assert.throws(() => themeToNativeWind(defaultTheme), /v1\.1/);
});
