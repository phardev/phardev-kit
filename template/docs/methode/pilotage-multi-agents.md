# Méthode de pilotage multi-agents

Opérationnel pour piloter plusieurs agents Cursor en parallèle sur un projet
généré depuis le kit. Complète AGENTS-core (1 issue = 1 worktree = 1 PR) sans
le remplacer. (#111 / kit-proposal 029)

## Fenêtre = issue = worktree

| Élément | Convention |
|---|---|
| Issue | `#N` |
| Branche | `feature/<N>-<slug>` depuis `dev` |
| Worktree | `~/Desktop/<repo>-<N>` |
| Fenêtre Cursor | une conversation = une issue (sauf REVUE / architecte) |

Créer ou réutiliser le worktree Desktop au démarrage (`start-issue`). Ne pas
coder dans le clone principal si d’autres fenêtres sont actives.

### Après merge

Quand Victor a mergé la PR : nettoyer le worktree (supprimer le dossier
`~/Desktop/<repo>-<N>`, retirer la branche locale). Message type côté
architecte : « `#<PR> mergée : nettoie le worktree…` ».

## Cycle revue → corrections → merge

1. Implémentation dans la fenêtre de l’issue → `pnpm ci:local` → ouvrir la PR.
2. Fenêtre **REVUE** (autre famille de modèles) → skill `pr-review` → commentaire.
3. Corrections **dans la fenêtre d’implémentation** (pas dans REVUE).
4. Relance REVUE sur le **delta seulement** (nouveaux commits).
5. Victor pose `revue-ok` si requis, merge.
6. Nettoyage worktree (ci-dessus).

Détail « Après la revue » : skill `pr-review`.

## Consignes agent (issues)

Toute issue de travail porte une section **`## Consignes agent`** (formulaire
`task` + `issue-body-sections.md`) : chemins, pièges, fichiers à ne pas
toucher, rappels worktree. Remplie à la création (`to-issues`) ou complétée
avant `start-issue`.

## Limites machine

- **Un seul** `ci:local` lourd à la fois sur une petite machine (CPU / Docker),
  même si le verrou est par projet depuis #108.
- **Maximum 4** fenêtres de code en parallèle (hors architecte / REVUE).

## Rôle de l’architecte

Conversation qui **pilote** les fenêtres (dispatch), **pas** celle qui code.

### En-têtes de message

Chaque message commence par un **en-tête visible** indiquant la fenêtre de
destination, par exemple :

```text
→ APO-042 (implémentation)
```

ou

```text
→ REVUE #112
```

### Nouvelle fenêtre

La **première ligne** du prompt de création est le **titre** de la conversation,
suivie de l’instruction de **nommer** la conversation avec ce titre.

Exemple :

```text
APO-042 — audit extraMetaKeys
Nomme cette conversation « APO-042 — audit extraMetaKeys ».
…
```

### Préfixes par projet

Préfixer les noms de fenêtres par un code projet court (ex. `APO-`, `KIT-`) pour
ne pas mélanger les worktrees quand plusieurs repos sont ouverts.

### Fenêtre REVUE

- **Une** fenêtre REVUE **par PR**.
- Modèle d’une **autre famille** que celui qui a codé (AGENTS-core / KIT-0018).
- Après la revue : corrections dans l’**implémentation** ; relecture **delta
  seulement** dans REVUE ; puis `revue-ok` (Victor), merge, message de nettoyage
  worktree.

### Capacité

Respecter les limites machine ci-dessus (1 `ci:local` lourd ; ≤ 4 fenêtres de
code).
