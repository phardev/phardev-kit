# ADR-0018 — Revue indépendante : skill pr-review + pré-audit

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Un modèle qui écrit et relit son propre code a les mêmes angles morts.

## Décision

- **Coding** : un **modèle fixe** (jamais le mode « Auto »).
- **Revue par le skill `pr-review`**, dans un **nouveau chat** Cursor, avec un **modèle d'une autre famille** que celui qui a codé ; **pas de coût supplémentaire**.
- Effort / profondeur accrue sur les PR 🔴 (voir ADR-0019).
- **Pré-audit de jalon par un modèle d'une autre famille** que celui qui code (ADR-0025).

## Conséquences

- Aucun abonnement ni facturation à l'usage pour la revue de PR ; le coût est celui des tokens du chat de revue déjà couvert par les abonnements modèles.

## Alternatives rejetées

- Cursor Bugbot : facturation à l'usage (~1–1,50 $ par revue) ; estimation 200 à 450 $ sur deux gros projets — rejeté pour le coût (demande explicite de Victor).
- CodeRabbit : doublon payant (24–30 $/dev/mois).

## Références

—

## Historique

- **2026-11-18** — Récolte kit : modèle fixe pour coder (jamais Auto) ; relecture avec un modèle d'une autre famille ; `pr-review` distingue repo kit (`template/.kit/` normal) vs projet généré (Closes #23). (demande Victor)
- **2026-11-11** — remplacement de Bugbot, demande explicite de Victor (coût).
