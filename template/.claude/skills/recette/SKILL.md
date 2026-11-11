---
name: recette
description: "Génère le plan de recette depuis les critères d'acceptation des issues dans docs/recette/<jalon>.md ; chaque test KO devient une issue de bug via to-issues (risque calculé, KIT-0019). À utiliser avant un jalon client, « plan de recette », « checklist recette », « KO de recette ». Ne pas pour la grille pré-audit (pre-audit), ni pour revue de code (code-review), ni pour smoke CI Playwright."
---

# recette

Plan de recette humaine / client à partir des issues. Pas un substitut de la CI ni du pré-audit.

## 1. Plan

1. Collecter les critères d'acceptation testables des issues du jalon.
2. Écrire `docs/recette/<jalon>.md` : pour chaque critère → cas de test, rôle, données nécessaires, résultat attendu, statut (à faire / OK / KO).
3. Ne pas inventer de critères absents des issues ; signaler les trous.

## 2. Exécution

Victor / le client déroule le plan. Cocher OK / KO dans le même fichier.

## 3. Tests KO → issues

Chaque **KO** devient une **issue de bug** créée via le skill **`to-issues`** (pas un prompt fichier) :

- titre clair, repro, critère source, lien vers `docs/recette/<jalon>.md` ;
- niveau de risque estimé selon les zones (KIT-0019) ;
- labels adaptés (`bug`, `ready-for-agent` si agentable).

Correction ensuite via `start-issue` sur ces issues.

## Pas ici

- Grille pré-audit → `pre-audit` (Lot 3)
- Revue de diff → `code-review`
- Smoke Playwright CI → harnais Lot 5
