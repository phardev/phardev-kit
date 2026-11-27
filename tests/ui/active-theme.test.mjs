import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  findKitConfigPath,
  loadActiveThemeId,
  resolveActiveTheme,
  resolveThemeModulePath,
  themeExportName,
} from "../../template/packages/ui/scripts/resolve-active-theme.mjs";

const uiRoot = join(
  fileURLToPath(new URL("../..", import.meta.url)),
  "template/packages/ui",
);

test("themeExportName camelCases hyphenated ids", () => {
  assert.equal(themeExportName("default"), "defaultTheme");
  assert.equal(themeExportName("example"), "exampleTheme");
  assert.equal(themeExportName("projet-pilote"), "projetPiloteTheme");
  assert.equal(themeExportName("my-brand"), "myBrandTheme");
});

test("resolveThemeModulePath prefers kit tokens/themes when no project file", () => {
  const path = resolveThemeModulePath(uiRoot, "default");
  assert.match(path, /tokens[/\\]themes[/\\]default\.ts$/);
  const example = resolveThemeModulePath(uiRoot, "example");
  assert.match(example, /tokens[/\\]themes[/\\]example\.ts$/);
});

test("resolveThemeModulePath throws on unknown id", () => {
  assert.throws(
    () => resolveThemeModulePath(uiRoot, "does-not-exist"),
    /Theme "does-not-exist" not found/,
  );
});

test("loadActiveThemeId defaults without config", async () => {
  assert.equal(await loadActiveThemeId(null), "default");
});

test("loadActiveThemeId reads kit.config.ts activeTheme literal", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-theme-cfg-"));
  try {
    writeFileSync(
      join(dir, "kit.config.ts"),
      `export const kitConfig = { ui: { activeTheme: "example" } };\n`,
    );
    const cfg = findKitConfigPath(dir);
    assert.ok(cfg);
    assert.equal(await loadActiveThemeId(cfg), "example");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("resolveActiveTheme loads kit default from this template", async () => {
  const { id, theme, path } = await resolveActiveTheme(uiRoot);
  assert.equal(id, "default");
  assert.equal(theme.name, "default");
  assert.match(path, /tokens[/\\]themes[/\\]default\.ts$/);
});

test("project/<id>-theme.ts wins over kit tokens/themes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-theme-ui-"));
  try {
    const projectDir = join(dir, "src/project");
    mkdirSync(projectDir, { recursive: true });
    mkdirSync(join(dir, "src/tokens/themes"), { recursive: true });
    writeFileSync(
      join(dir, "src/tokens/themes/demo.ts"),
      `export const demoTheme = { name: "kit-demo", color: { primary: "kit" } };\n`,
    );
    writeFileSync(
      join(projectDir, "demo-theme.ts"),
      `export const demoTheme = { name: "project-demo", color: { primary: "project" } };\n`,
    );
    writeFileSync(
      join(dir, "kit.config.ts"),
      `export const kitConfig = { ui: { activeTheme: "demo" } };\n`,
    );
    const { id, theme, path } = await resolveActiveTheme(dir, dir);
    assert.equal(id, "demo");
    assert.equal(theme.name, "project-demo");
    assert.match(path, /project[/\\]demo-theme\.ts$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("project/themes/<id>.ts is second priority", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-theme-nested-"));
  try {
    mkdirSync(join(dir, "src/project/themes"), { recursive: true });
    writeFileSync(
      join(dir, "src/project/themes/brand.ts"),
      `export const brandTheme = { name: "brand", color: { primary: "b" } };\n`,
    );
    writeFileSync(
      join(dir, "kit.config.ts"),
      `export const kitConfig = { ui: { activeTheme: "brand" } };\n`,
    );
    const { theme, path } = await resolveActiveTheme(dir, dir);
    assert.equal(theme.name, "brand");
    assert.match(path, /project[/\\]themes[/\\]brand\.ts$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("declared activeTheme missing from all three paths → clear error (no silent default)", async () => {
  const { assertActiveThemeResolves } = await import(
    "../../template/packages/ui/scripts/assert-active-theme.mjs"
  );
  const dir = mkdtempSync(join(tmpdir(), "kit-theme-missing-"));
  try {
    mkdirSync(join(dir, "src/project"), { recursive: true });
    mkdirSync(join(dir, "src/tokens/themes"), { recursive: true });
    writeFileSync(
      join(dir, "kit.config.ts"),
      `export const kitConfig = { ui: { activeTheme: "ghost" } };\n`,
    );
    await assert.rejects(
      () => assertActiveThemeResolves(dir, dir),
      /Theme "ghost" not found/,
    );
    await assert.rejects(
      () => resolveActiveTheme(dir, dir),
      /Theme "ghost" not found/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
