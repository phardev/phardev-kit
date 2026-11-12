import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parseGrilleYaml } from "./helpers/parse-grille.mjs";
import { templateRoot } from "./helpers/kit-lock-fixture.mjs";

const grillePath = join(templateRoot, ".kit", "pre-audit", "grille.yaml");

const REQUIRED = [
  "id",
  "title",
  "origin",
  "criticite",
  "verification",
  "kit_adr",
];

const CRIT_ELEVE_FINDINGS = [
  // Audit A — critiques / élevés validés + BDD perf + infra
  "F-01",
  "F-02",
  "F-03",
  "F-04",
  "F-05",
  "F-06",
  "F-07",
  "F-08",
  "F-09",
  "F-37",
  "F-38",
  "F-62",
  "F-63",
  "BE-01",
  "BE-02",
  "BE-03",
  "BE-04",
  "BE-05",
  "BE-06",
  "BE-07",
  "BDD-29",
  "BDD-30",
  "BDD-31",
  "BDD-32",
  "BDD-33",
  "BDD-PERF-UNIQUE-MV",
  "BDD-PERF-CONN-STORM",
  "BDD-PERF-LONG-QUERY",
  "BDD-PERF-TEMP-FILES",
  "BDD-OPS-DIRECT-ACCESS",
  "BDD-OPS-CRON-ALERT",
  "BDD-PERF-ON-CONFLICT",
  "BDD-PERF-UNUSED-INDEX",
  "BDD-PERF-BLOAT",
  "BDD-PERF-ANALYZE",
  "AWS-IAM-MFA",
  "AWS-LAMBDA-SECRETS",
  "AWS-DNS",
  "AWS-SSH",
  "AWS-RDS-PUBLIC",
  "AWS-EBS-ENCRYPT",
  "AWS-ROOT-MFA",
  "AWS-IAM-LONG-KEYS",
  "AWS-IAM-GROUPS",
  "AWS-IAM-PASSWORD-POLICY",
  "AWS-IMDSV2",
  "AWS-RDS-HA-BACKUP",
  "AWS-VPC-FLOW",
  "AWS-S3-CROSS",
  "AWS-MONITORING",
  "AWS-JOBS-ALERT",
  // Audit B
  "B-PERF-01",
  "B-RISK-PERFORMANCE",
  "B-RISK-TOOMANY-TECH",
  "B-RDBMS-DATA-01",
  "B-LOOP-01",
  "B-DATASIZE-01",
  "B-CNCPTN-DOC-01",
  "B-CNCPTN-MONITR-01",
  "A01-2021-05",
  "A01-2021-06",
  "A01-2021-09",
];

test("grille.yaml existe et parse", () => {
  assert.ok(existsSync(grillePath), "template/.kit/pre-audit/grille.yaml manquant");
  const { version, rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  assert.equal(version, 1);
  assert.ok(rules.length >= 60, `trop peu de règles: ${rules.length}`);
});

test("identifiants uniques + champs obligatoires", () => {
  const { rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  const ids = rules.map((r) => r.id);
  assert.equal(ids.length, new Set(ids).size, "ids PA-* non uniques");

  for (const r of rules) {
    for (const k of REQUIRED) {
      assert.ok(r[k] != null, `${r.id}: champ ${k} manquant`);
    }
    assert.match(r.id, /^PA-[A-Z]+-\d{2}$/, `${r.id}: format id`);
    assert.ok(r.title && r.title.length > 8, `${r.id}: title trop court`);
    assert.ok(r.origin?.source, `${r.id}: origin.source`);
    assert.ok(r.origin?.finding, `${r.id}: origin.finding`);
    assert.ok(
      ["critique", "eleve", "moyen", "faible"].includes(r.criticite),
      `${r.id}: criticite invalide ${r.criticite}`,
    );
    assert.ok(
      ["auto-ci", "revue-modele", "humain"].includes(r.verification?.mode),
      `${r.id}: mode invalide`,
    );
    if (r.verification.mode === "auto-ci") {
      assert.ok(
        r.verification.check && r.verification.check.length > 3,
        `${r.id}: check obligatoire pour auto-ci`,
      );
    }
    const adr = r.kit_adr;
    if (adr === "aucune") continue;
    assert.ok(Array.isArray(adr) && adr.length > 0, `${r.id}: kit_adr liste`);
    for (const a of adr) {
      assert.match(a, /^KIT-\d{4}$/, `${r.id}: kit_adr ${a}`);
    }
  }
});

test("≥ 60 % des règles en auto-ci", () => {
  const { rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  const auto = rules.filter((r) => r.verification.mode === "auto-ci").length;
  const pct = auto / rules.length;
  assert.ok(
    pct >= 0.6,
    `auto-ci ${auto}/${rules.length} = ${(pct * 100).toFixed(1)}% < 60%`,
  );
  console.log(`auto-ci: ${auto}/${rules.length} (${(pct * 100).toFixed(1)}%)`);
});

test("100 % des findings critiques/élevés retenus couverts", () => {
  const { rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  const findings = new Set(rules.map((r) => r.origin.finding));
  const missing = CRIT_ELEVE_FINDINGS.filter((f) => !findings.has(f));
  assert.deepEqual(missing, [], `findings non couverts: ${missing.join(", ")}`);
});

test("F-41 F-42 F-46 retenus multi-tenant avec criticité d'origine", () => {
  const { rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  for (const f of ["F-41", "F-42", "F-46"]) {
    const r = rules.find((x) => x.origin.finding === f);
    assert.ok(r, `${f} manquant`);
    assert.equal(r.criticite, "moyen", `${f} doit rester moyen`);
    assert.equal(r.retenu, "multi-tenant", `${f} retenu: multi-tenant`);
  }
});

test("OWASP A01–A10 présents", () => {
  const { rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  for (let i = 1; i <= 10; i++) {
    const code = `A${String(i).padStart(2, "0")}:2021`;
    assert.ok(
      rules.some((r) => r.origin.finding === code),
      `OWASP ${code} manquant`,
    );
  }
});

test("rapport kit_adr: aucune", () => {
  const { rules } = parseGrilleYaml(readFileSync(grillePath, "utf8"));
  const aucune = rules.filter((r) => r.kit_adr === "aucune").map((r) => r.id);
  console.log("kit_adr: aucune →", aucune.length ? aucune.join(", ") : "(aucune)");
  // Au moins documenté ; PA-SEC-08 attendu (eval shell entrypoint)
  assert.ok(aucune.includes("PA-SEC-08"), "PA-SEC-08 doit être kit_adr: aucune");
});

test("skills pre-audit et prod-ready présents", () => {
  for (const name of ["pre-audit", "prod-ready"]) {
    const p = join(
      templateRoot,
      ".kit",
      "skills",
      "phardev",
      name,
      "SKILL.md",
    );
    assert.ok(existsSync(p), `manquant ${name}/SKILL.md`);
    const text = readFileSync(p, "utf8");
    assert.match(text, new RegExp(`name:\\s*${name}`));
    assert.match(text, /description:/);
  }
});

test("scripts prod-ready lecture seule présents", () => {
  const dir = join(templateRoot, ".kit", "scripts", "prod-ready");
  assert.ok(existsSync(dir));
  const sh = readdirSync(dir).filter((f) => f.endsWith(".sh"));
  assert.ok(sh.length >= 10, `scripts insuffisants: ${sh.length}`);
  for (const f of sh) {
    const body = readFileSync(join(dir, f), "utf8");
    assert.match(body, /^#!/m, `${f}: shebang`);
    assert.match(body, /lecture seule|KIT-0023/, `${f}: mention lecture seule`);
    assert.equal(
      /aws\s+\w+\s+(create|delete|put|update|modify|terminate|run-instances)/i.test(
        body,
      ),
      false,
      `${f}: commande AWS d'écriture détectée`,
    );
  }
});
