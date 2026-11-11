---
name: kit-proposal
description: "Ouvre une évolution structurelle du kit : fiche docs/kit-proposals/NNN.md + issue dans phardev-kit. À utiliser quand on voudrait le changement dès le jour 1 du prochain projet, ou qu'on touche .kit/ / un fichier verrouillé. Ne pas pour une évolution spécifique métier (reste dans le projet) ni pour la récolte hebdo (kit-harvest). (KIT-0020)"
---

# kit-proposal

Canal unique pour faire évoluer le kit sans casser le verrouillage. (KIT-0020)

## Spécifique ou structurel ?

- Un mot du **métier** → évolution **spécifique** : reste dans le projet (`AGENTS.local.md`, `docs/`, apps). Pas de kit-proposal.
- « Je le voudrais dès le jour 1 du prochain projet » → **structurel** → ce skill.

## Livrables

1. Fiche `docs/kit-proposals/NNN.md` (numéro suivant dans le dossier) :
   - problème
   - proposition
   - impact (fichiers kit / projets concernés)
   - alternative locale (`kit.config.ts` en attendant)
2. Issue dans le repo **`phardev-kit`** pointant vers la fiche.

## Confidentialité (repo kit partagé)

La fiche et l'issue sont **génériques** : pas de nom de client, pas de donnée métier, pas d'extrait de code client. Le repo kit est partagé entre tous les projets.

## Pendant l'attente

Ne pas modifier `.kit/`. Appliquer localement via un **point d'extension** `kit.config.ts` si possible. (KIT-0020, KIT-0027)

## Pas ici

Intégration des proposals acceptées → skill `kit-harvest`.
