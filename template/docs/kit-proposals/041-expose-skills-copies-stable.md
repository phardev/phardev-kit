# Kit-proposal 041 — `expose-skills` : copies `pr-review` stables (identiques ou ignorées)

- **Date** : 2026-12-05
- **Projet source** : (kit / projets générés — `ci:local`)
- **Statut** : acceptée en récolte (rc.10 PR A)
- **Issue phardev-kit** : https://github.com/phardev/phardev-kit/issues/126

## Contexte

`pnpm expose-skills` (appelé par `ci:local`) recopie les skills depuis
`.kit/skills/` vers `.cursor/skills/` et `.claude/skills/`. Ces copies sont
**versionnées** (les outils agents les lisent dans le repo). Quand elles
divergent de la source, `expose-skills` réécrit et salit la branche sans
changement métier.

## Proposition (retenue)

1. Copies **versionnées**, **byte-identiques** à la source.
2. `check-skills-exposure` / `ci:local` **échoue** si divergence.
3. `expose-skills` **no-op** quand déjà identique (pas de rewrite inutile).

## Contournement local en attendant

- Ne pas committer les diffs produits uniquement par `expose-skills`.
- Restaurer : `git checkout -- .cursor/skills .claude/skills`.

## Critère « structurel »

Oui.
