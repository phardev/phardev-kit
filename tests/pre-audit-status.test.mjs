import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  countsAsConforme,
  isOpenBlocking,
  milestoneVerdict,
  resolveStatus,
  summarizeStatuses,
} from "./helpers/pre-audit-status.mjs";
import { parseGrilleYaml } from "./helpers/parse-grille.mjs";
import { templateRoot } from "./helpers/kit-lock-fixture.mjs";

test("auto-ci : trois statuts distincts", () => {
  assert.equal(
    resolveStatus({ mode: "auto-ci", checkExists: true, checkPasses: true }),
    "conforme",
  );
  assert.equal(
    resolveStatus({ mode: "auto-ci", checkExists: true, checkPasses: false }),
    "non conforme",
  );
  assert.equal(
    resolveStatus({ mode: "auto-ci", checkExists: false, plannedLot: "7" }),
    "non vérifié — check prévu au Lot 7",
  );
});

test("revue-modele : conforme/non conforme seulement si revue externe faite", () => {
  assert.equal(
    resolveStatus({ mode: "revue-modele", externalReviewDone: false }),
    "non vérifié — revue externe non faite",
  );
  assert.equal(
    resolveStatus({
      mode: "revue-modele",
      externalReviewDone: true,
      externalReviewPasses: true,
    }),
    "conforme",
  );
  assert.equal(
    resolveStatus({
      mode: "revue-modele",
      externalReviewDone: true,
      externalReviewPasses: false,
    }),
    "non conforme",
  );
});

test("humain : conforme/non conforme seulement avec preuve Victor", () => {
  assert.equal(
    resolveStatus({ mode: "humain", humanProofProvided: false }),
    "non vérifié — preuve humaine manquante",
  );
  assert.equal(
    resolveStatus({
      mode: "humain",
      humanProofProvided: true,
      humanProofPasses: true,
    }),
    "conforme",
  );
  assert.equal(
    resolveStatus({
      mode: "humain",
      humanProofProvided: true,
      humanProofPasses: false,
    }),
    "non conforme",
  );
});

test("une règle non vérifiée n'est jamais comptée comme conforme", () => {
  const statuses = [
    resolveStatus({ mode: "auto-ci", checkExists: false, plannedLot: "7" }),
    resolveStatus({ mode: "revue-modele", externalReviewDone: false }),
    resolveStatus({ mode: "humain", humanProofProvided: false }),
  ];
  for (const s of statuses) {
    assert.equal(countsAsConforme(s), false);
    assert.equal(isOpenBlocking(s), true);
    assert.ok(s.startsWith("non vérifié"));
  }
  const mixed = summarizeStatuses([
    resolveStatus({ mode: "auto-ci", checkExists: true, checkPasses: true }),
    ...statuses,
    resolveStatus({ mode: "auto-ci", checkExists: true, checkPasses: false }),
  ]);
  assert.equal(mixed.conforme, 1);
  assert.equal(mixed.nonConforme, 1);
  assert.equal(mixed.nonVerifie, 3);
});

test("règle humain critique sans preuve → verdict FAIL", () => {
  const status = resolveStatus({
    mode: "humain",
    humanProofProvided: false,
  });
  assert.equal(status, "non vérifié — preuve humaine manquante");
  assert.equal(
    milestoneVerdict([{ criticite: "critique", status }]),
    "FAIL",
  );
  // Contrôle : avec preuve OK → PASS
  assert.equal(
    milestoneVerdict([
      {
        criticite: "critique",
        status: resolveStatus({
          mode: "humain",
          humanProofProvided: true,
          humanProofPasses: true,
        }),
      },
    ]),
    "PASS",
  );
});

test("skill : revue externe obligatoire + non vérifiées dans le rapport", () => {
  const skill = readFileSync(
    join(templateRoot, ".kit", "skills", "phardev", "pre-audit", "SKILL.md"),
    "utf8",
  );
  assert.match(skill, /autre famille de modèles que celui qui a codé/);
  assert.match(skill, /\(\*\*obligatoire\*\*, KIT-0025\)/);
  assert.doesNotMatch(skill, /si possible/);
  assert.match(skill, /Non vérifiées : N/);
  assert.match(skill, /non vérifié — revue externe non faite/);
  assert.match(skill, /non vérifié — preuve humaine manquante/);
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

  const status = resolveStatus({
    mode: "auto-ci",
    checkExists: false,
    plannedLot: "7",
  });
  assert.equal(status, "non vérifié — check prévu au Lot 7");
  assert.equal(countsAsConforme(status), false);
});
