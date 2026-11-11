# ADR-0014 — Limitation de débit

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Audit : pas de rate limiting sur forgot-password, throttling désactivé côté Django admin, pas de limite de taille de payload.

## Décision

- AWS WAF avec règles de débit devant CloudFront et le load balancer.
- Limitation intégrée de Better Auth sur login, reset et 2FA, stockée en base.
- Taille maximale de payload et d'import imposée dans `core` (ADR-0016).

## Conséquences

- Pas de Redis à opérer en v1.

## Alternatives rejetées

- Upstash Redis : écarté (hors AWS).

## Références

F-05, BE-02, BE-03.
