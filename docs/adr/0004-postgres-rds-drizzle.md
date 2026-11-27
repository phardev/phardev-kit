# ADR-0004 — Base de données : PostgreSQL sur RDS avec Drizzle

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Neon n'est plus souhaité ; la prod est sur AWS. Les audits demandent RLS et rôles minimaux ; audit externe B critique le QueryBuilder maison.

## Décision

- PostgreSQL sur Amazon RDS (eu-west-3).
- **PostgreSQL 17+ obligatoire** (pas de branche &lt; 17) : `transaction_timeout` par rôle est le filet d’abort SQL (N-03 / #96) ; l’image disposable est pinée `postgres:17.7`.
- **Drizzle ORM** (plutôt que Prisma) : policies RLS et rôles déclarés dans le schéma, SQL lisible, migrations en SQL relu, démarrage léger sur Lambda.
- Abandon de Neon pour les nouveaux projets. Les bases jetables de CI remplacent les branches Neon (ADR-0015).

## Conséquences

- Pas de branchement de base par PR comme Neon : remplacé par Postgres jetable en CI + un staging RDS.
- Courte période d'adaptation à Drizzle.
- Migrate / bootstrap contrôlent `server_version_num` (≥ 170000) avec message kit explicite, puis posent `ALTER ROLE … SET transaction_timeout` ; un cluster PG &lt; 17 échoue fail-closed.

## Alternatives rejetées

- Prisma : fonctionne avec RDS, mais RLS peu naturelle (extension client nécessaire).
- Neon : écarté (choix de tout héberger sur AWS).

## Références

BDD-29, BDD-32, B-RISK-TOOMANY-TECH.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-26** — PG17+ obligatoire + `transaction_timeout` défaut sur carriers / login disposable (#96 / kit-proposal 022 ; demande explicite Victor : pas de branche &lt; 17).
