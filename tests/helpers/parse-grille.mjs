/**
 * Parseur minimal de `.kit/pre-audit/grille.yaml` (schéma Lot 3).
 * Node pur — pas de dépendance yaml.
 *
 * @param {string} text
 * @returns {{ version: number, rules: object[] }}
 */
export function parseGrilleYaml(text) {
  const lines = text.split(/\r?\n/);
  /** @type {object[]} */
  const rules = [];
  let version = null;
  /** @type {object | null} */
  let current = null;
  /** @type {string | null} */
  let section = null; // origin | verification | kit_adr
  /** @type {string[]} */
  let kitAdrList = [];

  function flush() {
    if (!current) return;
    if (section === "kit_adr" && kitAdrList.length) {
      current.kit_adr = kitAdrList;
    }
    rules.push(current);
    current = null;
    section = null;
    kitAdrList = [];
  }

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    if (!line.trim() || line.trim().startsWith("#")) continue;

    const ver = line.match(/^version:\s*(\d+)\s*$/);
    if (ver) {
      version = Number(ver[1]);
      continue;
    }
    if (line.match(/^rules:\s*$/)) continue;

    const ruleStart = line.match(/^  - id:\s*(\S+)\s*$/);
    if (ruleStart) {
      flush();
      current = { id: ruleStart[1] };
      section = null;
      kitAdrList = [];
      continue;
    }

    if (!current) continue;

    const title = line.match(/^    title:\s*"(.*)"\s*$/);
    if (title) {
      current.title = title[1].replace(/\\"/g, '"');
      continue;
    }

    if (line.match(/^    origin:\s*$/)) {
      section = "origin";
      current.origin = {};
      continue;
    }
    if (line.match(/^    verification:\s*$/)) {
      section = "verification";
      current.verification = {};
      continue;
    }

    const kitScalar = line.match(/^    kit_adr:\s*(aucune)\s*$/);
    if (kitScalar) {
      current.kit_adr = "aucune";
      section = null;
      continue;
    }
    if (line.match(/^    kit_adr:\s*$/)) {
      section = "kit_adr";
      kitAdrList = [];
      continue;
    }

    const criticite = line.match(/^    criticite:\s*(\S+)\s*$/);
    if (criticite) {
      current.criticite = criticite[1];
      continue;
    }
    const retenu = line.match(/^    retenu:\s*(\S+)\s*$/);
    if (retenu) {
      current.retenu = retenu[1];
      continue;
    }

    if (section === "origin") {
      const src = line.match(/^      source:\s*(\S+)\s*$/);
      if (src) {
        current.origin.source = src[1];
        continue;
      }
      const finding = line.match(/^      finding:\s*(\S+)\s*$/);
      if (finding) {
        current.origin.finding = finding[1];
        continue;
      }
    }

    if (section === "verification") {
      const mode = line.match(/^      mode:\s*(\S+)\s*$/);
      if (mode) {
        current.verification.mode = mode[1];
        continue;
      }
      const check = line.match(/^      check:\s*"(.*)"\s*$/);
      if (check) {
        current.verification.check = check[1].replace(/\\"/g, '"');
        continue;
      }
    }

    if (section === "kit_adr") {
      const item = line.match(/^      - (KIT-\d{4}|aucune)\s*$/);
      if (item) {
        kitAdrList.push(item[1]);
        continue;
      }
    }
  }
  flush();

  if (version == null) throw new Error("version manquante");
  return { version, rules };
}
