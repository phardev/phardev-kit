# ADR-0001 — Un repo par projet client

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Aujourd'hui coexistent un gros monorepo (`phardev-monorepo`, 8 apps) et des repos séparés (projet-legacy, projet-mobile, projet-vitrine…). Les projets clients peuvent faire l'objet d'une licence exclusive ou d'une cession de code (projet client A), et seront audités.

## Décision

- Chaque projet client a **son propre repo**, organisé en monorepo pnpm + Turborepo à l'intérieur (`apps/*`, `packages/*`).
- Le kit vit dans son propre repo `phardev-kit`.
- Le partage entre projets passe par le kit (copie versionnée, ADR-0020) et le registre UI (ADR-0021), jamais par import direct d'un projet à l'autre.
- `phardev-monorepo` (produits internes Phardev) reste tel quel.

## Conséquences

- Un repo peut être transféré, audité ou confié à un tiers sans exposer les autres projets.
- Secrets, CI et droits sont isolés par projet.
- Plus de partage de code par import direct : compensé par le kit et le registre.

## Alternatives rejetées

- Un monorepo unique pour tout Phardev : rejeté (cession / audit impossibles proprement, rayon d'impact d'une fuite).

## Références

Session 1 — inventaire du workspace `ia/`.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
