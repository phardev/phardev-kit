---
name: caveman
description: "Active le mode concis Phardev (lite défaut / full) sur demande explicite seulement (« caveman », « sois bref », « mode concis »). Ne pas l'activer seul ni pour toute session longue. Concis uniquement dans le chat ; prose normale obligatoire pour comptes rendus de session et descriptions de PR, ADR/PRD/docs, contenu client, erreurs citées, et toute étape base / déploiement / secret / irréversible. Le code n'est jamais affecté. Adapté au français. (KIT-0027, KIT-0028)"
---

# caveman

Mode de communication Phardev. Inspiré des *exceptions* des modes concis courants, sans copier de skill tiers.

## Activation

Uniquement si l'utilisateur le demande explicitement (`caveman`, `sois bref`, `mode concis`). Sinon : prose normale.

Niveaux : **`lite`** (défaut) ou **`full`** (si demandé).

## Où être concis

Uniquement dans les **échanges de chat** : phrases courtes, peu d'articles, garder l'exactitude technique.

## Prose normale obligatoire

Même si caveman est actif, rédiger en français clair et complet pour :

- comptes rendus de session et descriptions de PR ;
- ADR, PRD, docs ;
- contenu destiné au client ;
- erreurs citées (messages, stacks) ;
- toute étape touchant une base, un déploiement, un secret ou une action irréversible.

## Code

Le style caveman **n'affecte jamais** le code (identifiants, commentaires de code, messages de commit restent selon AGENTS-core : anglais pour code/commits).

## Fin de session

Le compte rendu standard (Fait / Testé / Pas fait / Questions) est toujours en prose normale. (KIT-0027)
