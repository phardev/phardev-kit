# ADR-0010 — Comptes AWS : deux modes d'hébergement

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Victor développe parfois pour un client, parfois pour lui. Audit : compte admin sans MFA, clés longue durée, domaine chez un tiers.

## Décision

- Paramètre du kit à la création : `hosting: client | phardev`.
- **Mode client** : AWS Organization au nom et payée par le client, comptes `staging` + `prod`, domaine au nom du client.
- **Mode Phardev** : Organization Phardev, un compte par produit × environnement.
- **Cas intermédiaire** (Phardev héberge pour un client) : compte dédié dans l'Organization Phardev, transférable au client.
- Règle : un projet = des comptes AWS dédiés, jamais partagés.
- Accès humain : IAM Identity Center (SSO) + MFA obligatoire, aucun utilisateur IAM, révocable.
- CI : GitHub OIDC, zéro clé longue durée.
- Le kit fournit le bootstrap : Organization, comptes, SSO, rôle OIDC, CloudTrail, budgets et alertes de coût.

## Conséquences

- Condition à ajouter aux devis en mode client : création du compte racine par le client + invitation de Phardev.
- Responsabilités infra clairement délimitées.

## Alternatives rejetées

- Héberger tous les clients dans un compte Phardev partagé : rejeté (transfert, audit et coûts impossibles à isoler).

## Références

Compte admin sans MFA (§6.1), Lambda avec identifiants en clair, domaine `api.client.example.com` chez un tiers.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
