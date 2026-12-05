/**
 * Découverte et comparaison des skills (KIT-0027).
 * Sources kit : `.kit/skills/{pocock,phardev,vendor/<éditeur>}/<skill>/`
 * Sources projet : `skills/local/<skill>/`
 * Exposition : `.cursor/skills/<skill>/` et `.claude/skills/<skill>/`
 *
 * Repo kit seulement : `skills/kit/{pocock,phardev,vendor/<éditeur>}/` — jamais
 * embarqué dans les projets générés (ex. Anthropic skill-creator, KIT-0028).
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";

export const EXPOSE_TARGETS = [".cursor/skills", ".claude/skills"];

/**
 * @param {string} dir
 * @returns {boolean}
 */
function isDir(dir) {
  return existsSync(dir) && statSync(dir).isDirectory();
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
export function listImmediateSubdirs(dir) {
  if (!isDir(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

/**
 * Collecte pocock / phardev / vendor/<éditeur> sous une racine skills.
 * @param {string} skillsRoot
 * @param {string} originLabel  préfixe pour les messages d'erreur
 * @returns {{ skills: Map<string, string>, errors: string[] }}
 */
export function collectSkillsFromRoot(skillsRoot, originLabel) {
  /** @type {Map<string, string>} */
  const skills = new Map();
  /** @type {string[]} */
  const errors = [];

  /**
   * @param {string} name
   * @param {string} abs
   * @param {string} origin
   */
  function add(name, abs, origin) {
    if (skills.has(name)) {
      errors.push(
        `skill en double dans ${origin}: "${name}" (${skills.get(name)} et ${abs})`,
      );
      return;
    }
    skills.set(name, abs);
  }

  if (!isDir(skillsRoot)) {
    return { skills, errors };
  }

  for (const bucket of ["pocock", "phardev"]) {
    const bucketDir = join(skillsRoot, bucket);
    for (const name of listImmediateSubdirs(bucketDir)) {
      add(name, join(bucketDir, name), `${originLabel}/${bucket}`);
    }
  }

  const vendorRoot = join(skillsRoot, "vendor");
  for (const editor of listImmediateSubdirs(vendorRoot)) {
    const editorDir = join(vendorRoot, editor);
    for (const name of listImmediateSubdirs(editorDir)) {
      add(
        name,
        join(editorDir, name),
        `${originLabel}/vendor/${editor}`,
      );
    }
  }

  return { skills, errors };
}

/**
 * @param {string} projectRoot
 * @returns {{ kit: Map<string, string>, local: Map<string, string>, errors: string[] }}
 */
export function collectSkillSources(projectRoot) {
  /** @type {Map<string, string>} */
  const kit = new Map();
  /** @type {Map<string, string>} */
  const local = new Map();
  /** @type {string[]} */
  const errors = [];

  const fromKit = collectSkillsFromRoot(
    join(projectRoot, ".kit", "skills"),
    ".kit/skills",
  );
  errors.push(...fromKit.errors);
  for (const [name, abs] of fromKit.skills) {
    kit.set(name, abs);
  }

  const localRoot = join(projectRoot, "skills", "local");
  for (const name of listImmediateSubdirs(localRoot)) {
    if (local.has(name)) {
      errors.push(
        `skill en double dans skills/local: "${name}" (${local.get(name)} et ${join(localRoot, name)})`,
      );
      continue;
    }
    local.set(name, join(localRoot, name));
  }

  for (const name of local.keys()) {
    if (kit.has(name)) {
      errors.push(
        `skill local "${name}" entre en conflit avec un skill du kit (${kit.get(name)}) — renomme le skill local`,
      );
    }
  }

  return { kit, local, errors };
}

/**
 * @param {string} projectRoot
 * @returns {Map<string, string>} name → abs source
 */
export function allSourcesOrThrow(projectRoot) {
  const { kit, local, errors } = collectSkillSources(projectRoot);
  if (errors.length > 0) {
    const err = new Error(errors.join("\n"));
    err.name = "SkillSourceError";
    throw err;
  }
  /** @type {Map<string, string>} */
  const all = new Map([...kit, ...local]);
  return all;
}

/**
 * Liste récursive des fichiers relatifs à `root`.
 * @param {string} root
 * @returns {string[]}
 */
export function listFilesRecursive(root) {
  /** @type {string[]} */
  const out = [];
  if (!isDir(root)) return out;

  /** @param {string} dir */
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (entry.isFile()) {
        out.push(relative(root, abs).split("\\").join("/"));
      }
    }
  }
  walk(root);
  return out.sort();
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {string[]} messages de divergence
 */
export function diffDirectories(a, b) {
  /** @type {string[]} */
  const msgs = [];
  const filesA = new Set(listFilesRecursive(a));
  const filesB = new Set(listFilesRecursive(b));

  for (const f of filesA) {
    if (!filesB.has(f)) {
      msgs.push(`manquant dans la copie: ${f}`);
      continue;
    }
    const ca = readFileSync(join(a, f));
    const cb = readFileSync(join(b, f));
    if (!ca.equals(cb)) {
      msgs.push(`contenu différent: ${f}`);
    }
  }
  for (const f of filesB) {
    if (!filesA.has(f)) {
      msgs.push(`fichier en trop dans la copie: ${f}`);
    }
  }
  return msgs;
}

/**
 * Expose skills into `.cursor/skills` / `.claude/skills`.
 * No-op per skill when the copy is already byte-identical (#126 / 041).
 * Orphans (exposed dirs not in sources) are removed.
 *
 * @param {string} projectRoot
 * @param {Map<string, string>} sources
 */
export function exposeSkills(projectRoot, sources) {
  for (const target of EXPOSE_TARGETS) {
    const targetDir = join(projectRoot, target);
    mkdirSync(targetDir, { recursive: true });

    const existing = new Set(listImmediateSubdirs(targetDir));
    for (const name of existing) {
      if (!sources.has(name)) {
        rmSync(join(targetDir, name), { recursive: true, force: true });
      }
    }

    for (const [name, src] of sources) {
      const dest = join(targetDir, name);
      if (existsSync(dest) && diffDirectories(src, dest).length === 0) {
        continue;
      }
      if (existsSync(dest)) {
        rmSync(dest, { recursive: true, force: true });
      }
      cpSync(src, dest, { recursive: true });
    }

    if (sources.size === 0) {
      writeFileSync(join(targetDir, ".gitkeep"), "", "utf8");
    } else {
      const keep = join(targetDir, ".gitkeep");
      if (existsSync(keep)) rmSync(keep, { force: true });
    }
  }
}

/**
 * @param {string} projectRoot
 * @param {string} exposeRel  e.g. .cursor/skills
 * @returns {string[]} skill names (dirs only)
 */
export function listExposedSkillNames(projectRoot, exposeRel) {
  return listImmediateSubdirs(join(projectRoot, exposeRel));
}

/**
 * @param {string} projectRoot
 * @returns {string} absolute path
 */
export function resolveProjectRoot(projectRoot) {
  return resolve(projectRoot);
}
