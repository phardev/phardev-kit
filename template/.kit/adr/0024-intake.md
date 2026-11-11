# ADR-0024 — Démarrer depuis un existant : skill `intake`

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le projet client B (mobile + API) part d'un prototype HTML cliquable + 119 décisions ; le projet client A (plateforme commerciale multi-tenant) d'une démo React utilisée comme référence (repartir de zéro).

## Décision

- **Mode « référence »** (v1.0) : l'existant est rangé dans `docs/reference/<source>/`, figé et daté, en lecture seule ; un check CI interdit de le modifier et de l'importer depuis `apps/` ou `packages/`.
- La version figée fait foi pour le périmètre contractuel.
- **4 livrables** :
  1. inventaire d'écrans (identifiants `E-…`, captures 375 / 768 / 1440, rôle, actions) ;
  2. traçabilité écran ↔ décisions ↔ issues, avec les trous signalés ;
  3. règles métier extraites en critères testables (dont budgets de perf issus des mesures) ;
  4. questions ouvertes → grill.
- Puis circuit normal : PRD → grill → data-model → issues. L'agent code depuis le kit ; la référence est une cible visuelle et comportementale, **jamais une source de code**.
- **Mode `brownfield`** (reprise réelle de code) : décrit dans une fiche, non construit en v1.0.

## Conséquences

- Environ une journée d'intake par projet ; protège le forfait (tout ce qui n'est pas dans la référence figée est hors périmètre).

## Alternatives rejetées

- Reprendre la démo du projet client A (plateforme commerciale multi-tenant) comme base : rejeté (audits à venir, socle non conforme).

## Références

—

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
