# ADR-0018 — Revue indépendante : Bugbot + modèle externe

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Un modèle qui écrit et relit son propre code a les mêmes angles morts.

## Décision

- **Cursor Bugbot sur chaque PR** (facturation à l'usage, ~1–1,50 $ par revue selon Cursor) ; effort élevé sur les PR 🔴.
- **Pré-audit de jalon par un modèle d'un autre fournisseur** que celui qui code (ADR-0025).

## Conséquences

- Estimation : 200 à 450 $ de Bugbot sur la durée de deux gros projets.

## Alternatives rejetées

- CodeRabbit : doublon avec Bugbot (24–30 $/dev/mois).

## Références

—
