# ADR-0004 — Base de données : PostgreSQL sur RDS avec Drizzle

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Neon n'est plus souhaité ; la prod est sur AWS. Les audits demandent RLS et rôles minimaux ; Axopen critique le QueryBuilder maison.

## Décision

- PostgreSQL sur Amazon RDS (eu-west-3).
- **Drizzle ORM** (plutôt que Prisma) : policies RLS et rôles déclarés dans le schéma, SQL lisible, migrations en SQL relu, démarrage léger sur Lambda.
- Abandon de Neon pour les nouveaux projets. Les bases jetables de CI remplacent les branches Neon (ADR-0015).

## Conséquences

- Pas de branchement de base par PR comme Neon : remplacé par Postgres jetable en CI + un staging RDS.
- Courte période d'adaptation à Drizzle.

## Alternatives rejetées

- Prisma : fonctionne avec RDS, mais RLS peu naturelle (extension client nécessaire).
- Neon : écarté (choix de tout héberger sur AWS).

## Références

BDD-29, BDD-32, AXO-RISK-TOOMANY-TECH.
