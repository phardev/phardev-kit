# ADR-0013 — Observabilité et alertes

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Audit : « absence totale de monitoring », extraction de données non détectable.

## Décision

- Logs structurés (pino) → CloudWatch, avec redaction automatique (ADR-0008).
- Sentry, région UE, pour les erreurs web, API et mobile.
- `pg_stat_statements` et log des requêtes lentes actifs par défaut.
- Tableau CloudWatch : p95 par action, erreurs, outbox, coût.
- Alertes à deux niveaux (ADR-0023).

## Conséquences

—

## Alternatives rejetées

—

## Références

A09-2021-01, A09-2021-04, §1.2 étape 5 (exfiltration non détectable).
