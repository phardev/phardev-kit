import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeRisk,
  levelForPath,
  matchGlob,
  packageJsonLevel,
  parseGuardrailJustifications,
} from "../../template/.kit/scripts/ci/risk.mjs";

test("chemin inconnu → 🟡", () => {
  assert.equal(levelForPath("apps/web/src/app/page.tsx"), "yellow");
  assert.equal(levelForPath("packages/ui/src/button.tsx"), "yellow");
  assert.equal(computeRisk({ files: [{ path: "random/foo.ts" }] }).level, "yellow");
});

test("composant listé 🟢", () => {
  assert.equal(levelForPath("apps/web/src/components/Button.tsx"), "green");
  assert.equal(levelForPath("apps/web/components/Card.tsx"), "green");
  assert.equal(levelForPath("docs/recette/jalon.md"), "green");
  assert.equal(levelForPath("apps/web/src/styles/theme.css"), "green");
});

test("composant avec use server → 🟡", () => {
  assert.equal(
    levelForPath("apps/web/src/components/Save.tsx", '+  "use server";\n+ export async function save() {}'),
    "yellow",
  );
  assert.equal(
    levelForPath("apps/web/src/components/X.tsx", "+ const url = process.env.API_URL;\n"),
    "yellow",
  );
  assert.equal(
    levelForPath("apps/web/src/components/X.tsx", "+ await fetch('/api');\n"),
    "yellow",
  );
  assert.equal(
    levelForPath("apps/web/src/components/X.tsx", "+ <div dangerouslySetInnerHTML={{ __html: x }} />\n"),
    "yellow",
  );
});

test("docs / .md citant use server → pas de promotion contenu (reste 🟢)", () => {
  const auditMd = [
    "+ ## Rapport pré-audit",
    '+ Citation: `"use server"` dans Server Actions.',
    "+ Aussi `process.env` et `fetch(` documentés.",
    "+ Ne pas utiliser `dangerouslySetInnerHTML`.",
  ].join("\n");
  assert.equal(levelForPath("docs/pre-audit/jalon.md", auditMd), "green");
  assert.equal(levelForPath("docs/recette/notes.html", "+ use server / process.env\n"), "green");
  const r = computeRisk({
    files: [
      { path: "docs/pre-audit/rapport.md", patch: auditMd },
      { path: "docs/ci/bootstrap.md", patch: "+ mention fetch(\n" },
    ],
  });
  assert.equal(r.level, "green");
  assert.equal(r.allowAutomerge, true);
  assert.equal(r.requireRevueOk, false);
});

test("nouvelle dépendance → 🔴", () => {
  const patch = [
    "@@ -10,6 +10,7 @@",
    '   "dependencies": {',
    '     "next": "16.4.6",',
    '+    "lodash": "4.17.21",',
    '     "react": "19.2.0"',
    "   }",
  ].join("\n");
  assert.equal(packageJsonLevel(patch), "red");
  assert.equal(levelForPath("apps/web/package.json", patch), "red");
  assert.equal(
    computeRisk({ files: [{ path: "packages/core/package.json", patch }] }).level,
    "red",
  );
});

test("montée de version seule → 🟡", () => {
  const patch = [
    "@@ -10,6 +10,6 @@",
    '   "dependencies": {',
    '-    "next": "16.4.5",',
    '+    "next": "16.4.6",',
    '     "react": "19.2.0"',
    "   }",
  ].join("\n");
  assert.equal(packageJsonLevel(patch), "yellow");
});

test("modif du script de risque → 🔴", () => {
  assert.equal(levelForPath(".kit/scripts/ci/risk.mjs"), "red");
  assert.equal(levelForPath(".kit/scripts/ci/guardrails.mjs"), "red");
  assert.equal(
    computeRisk({ files: [{ path: ".kit/scripts/ci/risk.mjs", patch: "+ x\n" }] }).level,
    "red",
  );
});

test("socle core / proxy / eslint → 🔴", () => {
  assert.equal(levelForPath("packages/core/src/engine/session.ts"), "red");
  assert.equal(levelForPath("packages/core/src/engine/define-private.ts"), "red");
  assert.equal(levelForPath("packages/core/src/project/permissions.ts"), "red");
  assert.equal(levelForPath("apps/web/src/proxy.ts"), "red");
  assert.equal(levelForPath("apps/web/src/security/csp.ts"), "red");
  assert.equal(levelForPath("eslint.config.js"), "red");
  assert.equal(levelForPath("packages/db/src/schema.ts"), "red");
});

test("kit repo: template/packages/db/** évalué comme packages/db/** → 🔴 + revue-ok", () => {
  assert.equal(
    levelForPath("template/packages/db/migrations/0009_org.sql"),
    "red",
  );
  assert.equal(levelForPath("template/packages/db/src/schema.ts"), "red");
  assert.equal(levelForPath("template/docs/ci/bootstrap.md"), "green");
  const r = computeRisk({
    files: [
      { path: "template/packages/db/migrations/0009_org.sql", patch: "+ -- x\n" },
    ],
  });
  assert.equal(r.level, "red");
  assert.equal(r.requireRevueOk, true);
  assert.equal(r.allowAutomerge, false);
});

test("core métier hors socle → 🟡", () => {
  assert.equal(levelForPath("packages/core/src/project/demo-ping.ts"), "yellow");
});

test("justification garde-fous → min 🟡, pas d'automerge", () => {
  const body = [
    "## Fait",
    "- x",
    "",
    "## Justification garde-fous",
    "- `packages/foo.ts:@ts-ignore` — proto jetable",
    "",
    "## Questions",
    "- ?",
  ].join("\n");
  const justifications = parseGuardrailJustifications(body);
  assert.equal(justifications.length, 1);
  const r = computeRisk({
    files: [{ path: "docs/recette/jalon.md" }],
    prBody: body,
  });
  assert.equal(r.level, "yellow");
  assert.equal(r.allowAutomerge, false);
  assert.ok(r.reasons.some((x) => x.includes("justification")));
});

test("composant UI → revue-ok même en 🟢 (pas d'automerge)", () => {
  const r = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  assert.equal(r.level, "green");
  assert.equal(r.requireRevueOk, true);
  assert.equal(r.allowAutomerge, false);
});

test("PR docs → pas de revue-ok", () => {
  const r = computeRisk({
    files: [{ path: "docs/ci/bootstrap.md", patch: "+ x\n" }],
  });
  assert.equal(r.level, "green");
  assert.equal(r.requireRevueOk, false);
  assert.equal(r.allowAutomerge, true);
});

test("matchGlob basics", () => {
  assert.ok(matchGlob("apps/web/src/components/A.tsx", "apps/*/src/components/**"));
  assert.ok(!matchGlob("apps/web/src/app/page.tsx", "apps/*/src/components/**"));
});
