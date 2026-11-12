# ADR-0016 — Performance et scalabilité mesurées

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le projet audité antérieur « souffre de lenteurs importantes » ; une requête jusqu'à 11 minutes ; CPU à 99 % ; 30 index inutiles ; aucun ANALYZE.

## Décision

- **Seed « volume réel »** paramétrable (ex. 300 pharmacies × 2 ans × 20 labos), généré une fois en base modèle.
- **Budgets p95** déclarés par requête critique, vérifiés en CI de nuit sur le volume réel.
- Vérification des plans d'exécution (`EXPLAIN`) des requêtes clés.
- Détection des N+1 : nombre de requêtes SQL par action compté en test, avec plafond.
- Dans `core` : pagination obligatoire (limite max Zod), taille max des payloads et imports, timeouts sur tous les appels externes, filtres nombreux en POST.
- Pas de cache ni de QueryBuilder maison : cache standard Next.js + Drizzle.
- Analytique lourde : agrégats pré-calculés par `apps/worker`, rafraîchissement incrémental. Réplique en lecture seulement sur mesure, par ADR.
- Prod : tableau p95, alerte de dérive, ANALYZE et revue des index inutilisés planifiés.
- **Test de charge k6 sur staging avant chaque jalon**, résultats archivés.

## Conséquences

- Une demi-journée par projet pour le seed de perf.

## Alternatives rejetées

- Optimiser après coup : rejeté (situation du projet audité antérieur).

## Références

B-PERF-01, B-RISK-PERFORMANCE, B-RISK-TOOMANY-TECH, §5.4 (audit externe A), F-61.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
