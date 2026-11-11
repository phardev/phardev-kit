# ADR-0027 — Règles des agents et catalogue de skills

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Skills éparpillés entre `.claude/`, `.agents/` et `.cursor/` ; deux outils (Cursor et le modèle de pré-audit) doivent lire les mêmes règles.

## Décision

- Format neutre : `AGENTS.md` → `.kit/rules/AGENTS-core.md` → `AGENTS.local.md`. Skills dans `.kit/skills/`, exposés automatiquement dans `.cursor/skills/` et `.claude/skills/`.
- Skills Matt Pocock intacts dans `.kit/skills/pocock/`, version figée ; adaptations = skills Phardev complémentaires.
- **Règles non négociables** (AGENTS-core) :
  - ne jamais lancer le serveur local (sauf strict besoin de test, arrêté juste après) ;
  - migrations / écritures uniquement sur bases jetables ; staging / prod jamais ;
  - jamais de push sur `main` ; une issue = une PR vers `dev` ;
  - TDD sur `core` ;
  - ne jamais affaiblir un garde-fou (`@ts-ignore`, `eslint-disable`, `.skip`, suppression de test) sans justification écrite ;
  - ne jamais modifier `.kit/` ni `docs/reference/` → `kit-proposal` ;
  - pas de nouvelle dépendance sans justification ;
  - s'arrêter et demander : contradiction avec data-model / CONTEXT, changement de matrice, critère ambigu, zone 🔴 non prévue ;
  - compte rendu de fin de session standard.
- Ordre de priorité : décisions du kit (ADR) > AGENTS.local > skills externes.
- Catalogue complet : `docs/skills-catalog.md` (ADR-0028).

## Conséquences

—

## Alternatives rejetées

—

## Références

A06-2021-03.
