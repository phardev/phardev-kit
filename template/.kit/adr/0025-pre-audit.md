# ADR-0025 — Pré-audit à chaque jalon

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Un client multi-tenant a fait auditer le projet audité antérieur par l’audit externe A et l’audit externe B et fera auditer le projet client A (plateforme commerciale multi-tenant).

## Décision

- **Grille** `.kit/pre-audit/grille.yaml` : chaque finding des deux audits + OWASP A01–A10 devient une règle `PA-<domaine>-NN` avec son origine.
- Mode de vérification par règle : 🤖 CI / 🔍 revue modèle / 👤 Victor. Objectif : un maximum en 🤖 ; tout problème vérifiable par machine trouvé en pré-audit → `kit-proposal` pour l'automatiser.
- **À chaque PR** : gitleaks, osv-scanner, Semgrep (règles OWASP), lint, headers / CSP.
- **Chaque nuit** : OWASP ZAP sur staging, Prowler sur le compte staging.
- **À chaque jalon** : SonarQube Community, objectif maintenabilité > 80/100.
- **Rituel de jalon** : grille complète ; revue par un modèle d'une autre famille de modèles en posture d'auditeur ; rapport au format « criticité / preuve / correction » (audit externe A) ; **zéro critique / élevé ouvert** pour franchir le jalon ; moyens et faibles en issues datées.
- Les rapports de pré-audit sont partageables avec le client.

## Conséquences

- Outils gratuits ; revue externe : quelques dizaines d'euros par jalon ; une demi-journée de corrections par jalon.

## Alternatives rejetées

—

## Références

Rapports de l’audit externe A (22/06/2026) et audit externe B (18/05/2026).

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
