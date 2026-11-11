# ADR-0023 — Mise en production et exploitation

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Catégorie la plus lourde de l'audit : pas de monitoring, pas de CloudTrail, accès humain direct à la prod depuis une IP résidentielle, rafraîchissements sans alerte, sessions non documentées. Victor est seul, sans astreinte d'équipe.

## Décision

- **Skill `prod-ready`** : checklist **bloquante** pour la première release, revérifiée automatiquement chaque semaine :
  - comptes : MFA partout, aucun utilisateur IAM, aucune clé longue durée ;
  - réseau : aucun port public hors load balancer / CloudFront, base en sous-réseau privé, IMDSv2 forcé ;
  - données : sauvegardes ≥ 14 j, test de restauration < 30 j, chiffrement ;
  - surveillance : CloudTrail, alertes, Sentry ;
  - gouvernance : domaine au nom du propriétaire, liste des accès, contacts incident du client.
- **Zéro connexion directe à la base de prod** : rôle `lecture` temporaire via SSM Session Manager, accès journalisé.
- Alertes : 🔴 immédiates (SMS / push), 🟡 différées (email / résumé quotidien). Sonde externe toutes les minutes.
- **Runbooks** `docs/runbooks/` : site en panne, base saturée, intégration en échec, suspicion de compromission, restauration.
- Contrats de maintenance : délais réalistes (ex. prise en compte d'un bloquant sous 4 h ouvrées).

## Conséquences

- Environ une journée par projet pour dérouler la checklist la première fois.

## Alternatives rejetées

—

## Références

§6.1 à §6.3 (audit externe A), accès direct prod (§5.4), pg_cron non fonctionnel.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
