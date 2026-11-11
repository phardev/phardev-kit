---
name: recette
description: "Génère le plan de recette dans docs/recette/<jalon>.md (staging, données de test — jamais prod, KIT-0011). Chaque KO → issue de bug via to-issues ; KO isolé → mode rapide (issue directe avec titres issue-body-sections.md, sans to-tickets). À utiliser avant un jalon client, « plan de recette », « KO de recette ». Ne pas pour pre-audit, code-review, ni smoke CI Playwright."
---

# recette

Plan de recette humaine / client à partir des issues. Pas un substitut de la CI ni du pré-audit.

## Environnement

La recette se déroule sur **staging** avec des **données de test**. **Jamais en prod.** (KIT-0011)

## 1. Plan

1. Collecter les critères d'acceptation testables des issues du jalon.
2. Écrire `docs/recette/<jalon>.md` : pour chaque critère → cas de test, rôle, données nécessaires, résultat attendu, statut (à faire / OK / KO).
3. Ne pas inventer de critères absents des issues ; signaler les trous.

## 2. Exécution

Victor / le client déroule le plan sur staging. Cocher OK / KO dans le même fichier.

## 3. Tests KO → issues

### Plusieurs KO / lot

Chaque **KO** devient une **issue de bug** via le skill **`to-issues`** (pas un prompt fichier) :

- titre clair, repro, critère source, lien vers `docs/recette/<jalon>.md` ;
- niveau de risque estimé (KIT-0019) ;
- labels adaptés (`bug`, `ready-for-agent` si agentable).

### Mode rapide — KO isolé

Pour **un seul** KO : créer **directement** l'issue de bug avec les titres lus depuis `.kit/rules/issue-body-sections.md`, **sans** passer par `to-tickets` / le quiz de découpage. Toujours estimer le risque (KIT-0019).

Correction ensuite via `start-issue` sur ces issues.

## Pas ici

- Grille pré-audit → `pre-audit` (Lot 3)
- Revue de diff → `code-review`
- Smoke Playwright CI → harnais Lot 5
