---
name: pre-audit
description: "Déroule la grille .kit/pre-audit/grille.yaml à un jalon : rapport criticité / preuve / correction ; zéro critique ou élevé ouvert pour franchir. À utiliser pour « pré-audit », « jalon », « grille PA- ». Ne pas pour recette client (recette), revue de PR (pr-review), ni checklist prod AWS (prod-ready). (KIT-0025)"
---

# pre-audit

Rituel de jalon (KIT-0025). Source de vérité : `.kit/pre-audit/grille.yaml`.

## Quand

Avant de déclarer un **jalon** franchi, ou sur demande « pré-audit ».

## Méthode

1. Lire **toute** la grille `.kit/pre-audit/grille.yaml`.
2. Pour chaque règle `PA-*` :
   - selon `verification.mode`, attribuer **exactement un** des trois **statuts** (section suivante) ;
   - consigner **criticité**, **preuve**, **correction** (issue ou correctif).
3. Les règles avec `retenu: multi-tenant` restent dans le rapport même si `criticite: moyen`.
4. **Ne jamais** copier un PDF d'audit ni un extrait brut de rapport client dans le repo.
5. Produire le rapport dans la **PR** du jalon (ou commentaire d'issue), format ci-dessous.

## Statuts (tous les modes)

Exactement l'un des trois : **conforme** | **non conforme** | **non vérifié — …**

### `auto-ci`

| Statut | Quand |
|---|---|
| **conforme** | le check **existe** dans le projet / la CI **et** il **passe** |
| **non conforme** | le check **existe** **et** il **échoue** |
| **non vérifié — check prévu au Lot N** | le check **n'existe pas encore** (texte `check` de la grille : lot à venir) |

### `revue-modele`

Revue par un **modèle d'une autre famille de modèles que celui qui a codé** (**obligatoire**, KIT-0025).

| Statut | Quand |
|---|---|
| **conforme** | revue externe faite **et** verdict OK |
| **non conforme** | revue externe faite **et** finding / écart |
| **non vérifié — revue externe non faite** | pas de revue par un modèle d'une autre famille de modèles que celui qui a codé |

### `humain`

| Statut | Quand |
|---|---|
| **conforme** | preuve fournie **par Victor** **et** OK |
| **non conforme** | preuve fournie **par Victor** **et** écart |
| **non vérifié — preuve humaine manquante** | aucune preuve fournie par Victor |

### Règles communes

- Une règle **non vérifiée** n'est **jamais** comptée comme **conforme**.
- Une règle **non conforme** ou **non vérifiée** compte comme **ouverte**.
- Critique ou élevé **ouvert** (non conforme **ou** non vérifié) → **jalon bloqué**.
- Le rapport affiche obligatoirement le **nombre de règles non vérifiées**.

## Seuil de passage

- **Zéro** règle `critique` ou `eleve` **ouverte** → jalon franchissable (verdict **PASS**).
- Sinon verdict **FAIL**.
- Moyens / faibles (et multi-tenant moyens ouverts) → issues datées, non bloquantes pour le jalon sauf décision contraire de Victor.

## Sortie (obligatoire)

```markdown
## Pré-audit — <jalon>

### Synthèse
- Critiques ouverts : N
- Élevés ouverts : N
- Moyens ouverts (dont multi-tenant) : N
- Non vérifiées : N
- Conformes : N
- Verdict : PASS | FAIL

### Règles
| Id | Mode | Criticité | Statut | Preuve | Correction |
|---|---|---|---|---|---|
| PA-… | auto-ci\|revue-modele\|humain | critique\|eleve\|moyen | conforme \| non conforme \| non vérifié — … | … | issue #… / — |

### kit_adr: aucune
Liste des règles encore sans décision kit (champ `kit_adr: aucune`) — ou « aucune ».
```

## Pas ici

- Recette fonctionnelle client → `recette`
- Checklist AWS première mise en prod → `prod-ready`
- Revue de PR → `pr-review` (pas dans le chat qui a codé)
