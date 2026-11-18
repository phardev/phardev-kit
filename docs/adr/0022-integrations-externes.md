# ADR-0022 — Modèle standard des intégrations externes

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Projet client B (mobile + API) : Tempo (pas de webhooks, ID inconnu = doublon, pas de PDF, IP fixe), Youtrust, GoCardless, Armado, Brevo, push. Projet client A (plateforme commerciale multi-tenant) : BCB, matrices, ventes. L’audit externe B : documentation des échanges inexistante.

## Décision

- **Un adaptateur par service** dans `packages/integrations/<service>` : client typé, chaque réponse validée par Zod ; fake pour les tests ; tests de contrat fake ↔ sandbox.
- `core` ne connaît que l'interface métier.
- **Sortants : outbox transactionnelle**, worker avec nouvelles tentatives espacées, file des échecs + alerte. Idempotence : correspondance `ref_externe` stockée, « chercher avant de créer ».
- **Entrants** : signature vérifiée, événement brut stocké puis traité de façon idempotente, rejouable.
- Services sans webhooks : synchronisation planifiée avec curseur, sur le worker à IP fixe.
- **Fiche obligatoire** `docs/integrations/<service>.md` (format, échecs, planification, limites, sandbox / accès, pièges), vérifiée en CI.
- Observabilité par intégration : appels, erreurs, latence, taille de l'outbox, alertes, timeouts.
- Le kit fournit le moteur (tables outbox / événements, worker, retries, rejeu).

## Conséquences

- Développement possible contre le fake avant l'arrivée des sandbox.

## Alternatives rejetées

- Appels directs depuis les handlers : rejeté (perte d'appels, doublons).

## Références

AXO §2.3 Prise en main, BE-04, BE-10, BE-17, BE-27.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-17** — Lot 6 : moteur outbox / inbound / worker (`@repo/integrations`), modèle `_template`, check CI des fiches, adaptateurs référence SES + HIBP, skill Phardev `integration`.
