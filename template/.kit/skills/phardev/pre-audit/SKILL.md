---
name: pre-audit
description: "Déroule la grille .kit/pre-audit/grille.yaml à un jalon : rapport criticité / preuve / correction ; zéro critique ou élevé ouvert pour franchir. À utiliser pour « pré-audit », « jalon », « grille PA- ». Ne pas pour recette client (recette), code-review, ni checklist prod AWS (prod-ready). (KIT-0025)"
---

# pre-audit

Rituel de jalon (KIT-0025). Source de vérité : `.kit/pre-audit/grille.yaml`.

## Quand

Avant de déclarer un **jalon** franchi, ou sur demande « pré-audit ».

## Méthode

1. Lire **toute** la grille `.kit/pre-audit/grille.yaml`.
2. Pour chaque règle `PA-*` :
   - selon `verification.mode` :
     - `auto-ci` — appliquer le **statut auto-ci** (ci-dessous) ;
     - `revue-modele` — revue en posture d'auditeur (modèle d'un autre fournisseur si possible) ;
     - `humain` — laisser à Victor (preuve manuelle).
   - consigner **criticité**, **preuve** (commande, extrait de log CI, capture, ADR), **correction** (issue ou correctif).
3. Les règles avec `retenu: multi-tenant` restent dans le rapport même si `criticite: moyen`.
4. **Ne jamais** copier un PDF d'audit ni un extrait brut de rapport client dans le repo.
5. Produire le rapport dans la **PR** du jalon (ou commentaire d'issue), format ci-dessous.

## Statuts pour une règle `auto-ci`

Exactement l'un des trois :

| Statut | Quand |
|---|---|
| **conforme** | le check **existe** dans le projet / la CI **et** il **passe** |
| **non conforme** | le check **existe** **et** il **échoue** |
| **non vérifié — check prévu au Lot N** | le check **n'existe pas encore** (texte `check` de la grille : lot à venir) |

Règles :

- Une règle **non vérifiée** n'est **jamais** comptée comme **conforme**.
- Une règle **non conforme** compte comme **ouverte** (bloque le jalon si `critique` / `eleve`).
- Une règle **non vérifiée** sur `critique` / `eleve` **bloque** aussi le jalon (pas de passage en aveugle).
- Le rapport affiche obligatoirement le **nombre de règles non vérifiées**.

## Seuil de passage

- **Zéro** règle `critique` ou `eleve` **ouverte** (non conforme **ou** non vérifiée) → jalon franchissable.
- Moyens / faibles (et multi-tenant moyens ouverts) → issues datées, non bloquantes pour le jalon sauf décision contraire de Victor.

## Sortie (obligatoire)

```markdown
## Pré-audit — <jalon>

### Synthèse
- Critiques ouverts : N
- Élevés ouverts : N
- Moyens ouverts (dont multi-tenant) : N
- Non vérifiées (check prévu plus tard) : N
- Conformes : N
- Verdict : PASS | FAIL

### Règles
| Id | Criticité | Statut | Preuve | Correction |
|---|---|---|---|---|
| PA-… | critique\|eleve\|moyen | conforme \| non conforme \| non vérifié — check prévu au Lot N | … | issue #… / — |

### kit_adr: aucune
Liste des règles encore sans décision kit (champ `kit_adr: aucune`) — ou « aucune ».
```

## Pas ici

- Recette fonctionnelle client → `recette`
- Checklist AWS première mise en prod → `prod-ready`
- Revue de diff → `code-review`
