import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  countsAsConforme,
  isOpenBlocking,
  resolveAutoCiStatus,
  summarizeAutoCiStatuses,
} from "./helpers/pre-audit-status.mjs";
import { parseGrilleYaml } from "./helpers/parse-grille.mjs";
import { templateRoot } from "./helpers/kit-lock-fixture.mjs";

test("auto-ci : trois statuts distincts", () => {
  assert.equal(
    resolveAutoCiStatus({ checkExists: true, checkPasses: true }),
    "conforme",
  );
  assert.equal(
    resolveAutoCiStatus({ checkExists: true, checkPasses: false }),
    "non conforme",
  );
  assert.equal(
    resolveAutoCiStatus({ checkExists: false, plannedLot: "7" }),
    "non vérifié — check prévu au Lot 7",
  );
});

test("une règle non vérifiée n'est jamais comptée comme conforme", () => {
  const unverified = resolveAutoCiStatus({
    checkExists: false,
    plannedLot: "7",
  });
  assert.equal(countsAsConforme(unverified), false);
  assert.equal(isOpenBlocking(unverified), true);

  const mixed = summarizeAutoCiStatuses([
    resolveAutoCiStatus({ checkExists: true, checkPasses: true }),
    resolveAutoCiStatus({ checkExists: true, checkPasses: true }),
    resolveAutoCiStatus({ checkExists: false, plannedLot: "4" }),
    resolveAutoCiStatus({ checkExists: false, plannedLot: "7" }),
    resolveAutoCiStatus({ checkExists: true, checkPasses: false }),
  ]);

  assert.equal(mixed.conforme, 2);
  assert.equal(mixed.nonConforme, 1);
  assert.equal(mixed.nonVerifie, 2);
  assert.equal(
    mixed.conforme + mixed.nonConforme + mixed.nonVerifie,
    5,
  );
  // Non vérifiées ≠ conformes
  assert.ok(mixed.nonVerifie > 0);
  assert.ok(!countsAsConforme("non vérifié — check prévu au Lot 7"));
});

test("rapport : le nombre de non vérifiées est affiché (synthèse)", () => {
  const skill = readFileSync(
    join(templateRoot, ".kit", "skills", "phardev", "pre-audit", "SKILL.md"),
    "utf8",
  );
  assert.match(skill, /Non vérifiées \(check prévu plus tard\) : N/);
  assert.match(
    skill,
    /non vérifié — check prévu au Lot N/,
  );
  assert.match(
    skill,
    /n'est \*\*jamais\*\* comptée comme \*\*conforme\*\*/,
  );
});

test("PA-SEC-08 : check Lot 7, kit_adr aucune, non vérifié tant que shellcheck absent", () => {
  const { rules } = parseGrilleYaml(
    readFileSync(join(templateRoot, ".kit", "pre-audit", "grille.yaml"), "utf8"),
  );
  const r = rules.find((x) => x.id === "PA-SEC-08");
  assert.ok(r);
  assert.equal(r.kit_adr, "aucune");
  assert.equal(r.verification.mode, "auto-ci");
  assert.match(r.verification.check, /shellcheck.*Lot 7/i);

  const status = resolveAutoCiStatus({
    checkExists: false,
    plannedLot: "7",
  });
  assert.equal(status, "non vérifié — check prévu au Lot 7");
  assert.equal(countsAsConforme(status), false);
});
