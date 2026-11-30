# ADR-0009 — Infrastructure : AWS via SST

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Choix de tout héberger en prod sur AWS. Il faut pouvoir redéployer la même stack dans le compte d'un client en une commande.

## Décision

- Infrastructure-as-code avec **SST** (Next.js via OpenNext sur Lambda + CloudFront ; Fargate pour `apps/api` et `apps/worker` quand une IP fixe ou un processus long est nécessaire).
- Région par défaut : eu-west-3 (Paris).
- IP fixe sortante (ex. API RH tierce) : NAT Gateway + IP Elastic, coût refacturé au client.
- Rien n'est créé à la main dans la console.

## Conséquences

- Un stage SST par environnement (ADR-0011).
- Coût NAT : environ 35–40 $/mois quand il est nécessaire.

## Alternatives rejetées

- ECS Fargate pour tout : plus cher au repos pour le web.
- Vercel en prod : écarté.

## Références

§6 (infra AWS) de l’audit externe A.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-30** — anonymisation rc.9 : retrait des noms de produits tiers identifiants (demande explicite de Victor).
