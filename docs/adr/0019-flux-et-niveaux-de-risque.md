# ADR-0019 — Flux de travail et niveaux de risque

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le goulot est la capacité de revue de Victor, seul développeur. Les prompts `pending/` / `done/` ont produit des doubles corpus.

## Décision

- **1 issue = 1 worktree = 1 PR.** L'issue GitHub est la seule source de vérité ; le prompt est généré depuis l'issue (skill `issue-to-prompt`).
- Modèle d'issue : contexte, critères d'acceptation testables, `area:*`, permissions touchées, tables touchées, hors périmètre, niveau de risque.
- Découpage avec graphe de dépendances (« bloquée par ») → 3 à 4 agents en parallèle.
- **Niveau de risque calculé à partir des fichiers modifiés**, pas déclaré par l'agent :

| Niveau | Exemples | Traitement avant merge |
|---|---|---|
| 🟢 faible | UI, textes, styles, composants sans logique | CI verte ; **pas de revue** obligatoire |
| 🟡 normal | logique `core`, écran avec données | CI + `pr-review` : **bloquants** corrigés dans la même PR |
| 🔴 sensible | auth, permissions, RLS, schéma / migrations, paiements, données sensibles, intégrations | CI + `pr-review` : **bloquants** et **importants de sécurité** corrigés ; CODEOWNERS |

**Revue en une seule passe** (skill `pr-review`) :

- Revue **avant merge** uniquement.
- Corrections dans la **même PR**.
- Nouvelle passe **seulement** s'il y avait un **bloquant**, limitée aux changements depuis la passe précédente.
- Le reste (hors seuils ci-dessus) → issues `à-traiter-plus-tard` ; le rapport `pr-review` en propose titres et corps.

- Branches : `feature/*` → PR → `dev` (déploiement auto en staging) ; `dev` → `main` par release (suite complète) → prod après approbation.
- Labels de triage conservés : `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, `à-traiter-plus-tard`.
- Relais inter-sessions : **commentaire** sur l'issue ou la PR. Pas de dossier `docs/handoffs/`.


## Conséquences

- Du code 🟢 arrive en staging sans revue humaine obligatoire ; filet : CI, recette, release approuvée.
- 🟡 / 🔴 : une passe de revue suffit dans le cas nominal ; la file Victor ne se multiplie pas en re-revues.

## Alternatives rejetées

- Fichiers `docs/prompts/pending|done` : abandonnés.
- Dossier `docs/handoffs/` : abandonné (doublon de corpus ; le relais vit sur GitHub).

## Références

Session 1 — contradictions doc ↔ réel. Harvest `docs/harvest/2026-11.md`.

## Historique

- **2026-11-19** — Projets : plus de `captures-diff` / job `visual`. Chemins UI (`apps/*/app/**`, `apps/*/components/**`, `packages/ui/**`) → `revue-ok` + pas d'automerge (« validation visuelle de Victor requise »). (kit-proposal 003)
- **2026-11-19** — Promotion contenu (`use server`, `process.env`, `fetch(`, `dangerouslySetInnerHTML`) limitée aux fichiers de code (`.ts`, `.tsx`, `.js`, `.mjs`, `.cjs`, `.jsx`) : citation dans un `.md` / `.html` / docs ne fait plus passer une PR 🟢 en 🟡. (retour premier projet, kit-proposal 002)
- **2026-11-19** — Plan GitHub gratuit : pas d'automerge natif (`--auto` / `--disable-auto`). Merge 🟢 = squash direct par `governance.yml` après vérification API des checks requis (app Actions 15368 + workflows kit) sur le commit exact (`--match-head-commit`) ; si la tête a bougé → pas de merge. (demande Victor, PR #51)
- **2026-11-18** — Lot 7 : calcul de risque automatisé (🟢 liste explicite / défaut 🟡 ; 🔴 socle auth/db/integrations/core engine, configs garde-fous, nouvelle dépendance) ; promotion contenu (`use server`, `process.env`, `fetch`, `dangerouslySetInnerHTML`) ; gouvernance anti-falsification (`pull_request_target` + checkout base + API) ; check `revue-ok` (🔴 ou `captures-diff`) ; automerge 🟢 squash / up-to-date (mécanisme natif `--auto`, remplacé le 2026-11-19 sur Free). (demande Victor)
- **2026-11-18** — Récolte kit : revue une seule passe ; corrections in-PR ; seuils 🟢 sans revue / 🟡 bloquants / 🔴 bloquants + importants sécurité ; différé en issues proposées par `pr-review` (Closes #17). (demande Victor)
- **2026-11-11** — harvest 2026-11 : abandon explicite de `docs/handoffs/` au profit des commentaires GitHub.
- **2026-11-11** — remplacement de Bugbot par le skill `pr-review` (ADR-0018, demande explicite de Victor).
