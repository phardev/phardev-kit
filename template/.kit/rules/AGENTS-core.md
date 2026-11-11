# AGENTS-core

> Squelette Lot 0 — contenu complet au Lot 2 (ADR-0027).

## Non négociables (aperçu)

- Ne jamais lancer le serveur local (sauf besoin strict de test, arrêté juste après).
- Migrations / écritures uniquement sur bases jetables ; staging / prod jamais.
- Jamais de push sur `main` ; une issue = une PR vers `dev`.
- TDD sur `packages/core`.
- Ne jamais affaiblir un garde-fou (`@ts-ignore`, `eslint-disable`, `.skip`, suppression de test) sans justification écrite.
- Ne jamais modifier `.kit/` ni `docs/reference/` → ouvrir une **kit-proposal**.
- Pas de nouvelle dépendance sans justification écrite (maintenue, utile, alternative existante).
- S'arrêter et demander : contradiction avec data-model / CONTEXT, changement de matrice, critère ambigu, zone 🔴 non prévue.
- Compte rendu de fin de session standard.

## Priorité

Décisions du kit (ADR) > `AGENTS.local.md` > skills externes.
