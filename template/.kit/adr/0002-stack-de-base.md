# ADR-0002 — Stack de base : TypeScript, Node, Next.js, Zod

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Il faut une stack unique pour que les presets, les skills et les agents ne réinventent rien d'un projet à l'autre.

## Décision

- TypeScript en mode strict partout.
- Node.js 24 LTS.
- pnpm + Turborepo.
- Next.js (App Router, dernière version stable) pour le web.
- Zod pour toute validation : variables d'environnement, entrées, sorties, réponses des services externes.

## Conséquences

- Une seule façon de valider, réutilisable entre client et serveur.
- Les versions sont tenues à jour par Renovate (ADR-0017).

## Alternatives rejetées

—

## Références

F-04 (Next.js avec 8 CVE actives), F-51 (~30 handlers sans validation Zod), BE-06 / BE-07 (configuration non validée).
