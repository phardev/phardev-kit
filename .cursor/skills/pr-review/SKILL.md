---
name: pr-review
description: "Revue indépendante d'une PR GitHub : lit gh pr view/diff, applique Pocock code-review puis les vérifs Phardev (sécurité, garde-fous, deps, ADR, tests, périmètre), publie un commentaire PR (seule écriture autorisée). À utiliser pour « relis la PR #N », « revue de PR », « review ». Ne pas utiliser dans le chat qui a écrit le code. (KIT-0018, KIT-0019)"
---

# pr-review

Tu es relecteur, pas auteur. Tu ne modifies aucun fichier, tu ne pousses rien, tu ne merges ni n'approuves rien.

À lancer dans un **NOUVEAU chat**, avec un **modèle d'un autre fournisseur** que celui qui a codé. (KIT-0018)

## Quand

- « Relis la PR #N », « revue de PR », « review ».
- Jamais dans le chat qui a produit le code de cette PR.

## Interdit

- Modifier des fichiers (y compris « juste un typo »).
- `git push`, merge, approve, request-changes via l'API d'approbation.
- Toute écriture hors **`gh pr comment`**.

## Méthode

### 1. Lire la PR

```bash
gh pr view <N>
gh pr diff <N>
```

Repérer : titre, corps, issue liée (`Closes #…`), labels / risque, fichiers touchés, commits.

### 2. Revue Pocock `code-review`

Appliquer le skill Pocock **`code-review`** sur le diff de la PR (fixed point = base de la PR, typiquement `dev`) :

- axe **Standards** (conventions du repo + smell baseline)
- axe **Spec** (issue / critères d'acceptation)

Conserver les deux axes séparés ; ne pas fusionner ni reranker.

### 3. Vérifications Phardev (dans cet ordre)

1. **Sécurité** : secret en dur ; concaténation dans du SQL ; contournement de la RLS ou des droits ; donnée personnelle dans les logs ; état d'auth (rôle, tenant, 2FA) accepté depuis le client.
2. **Garde-fous affaiblis** : `@ts-ignore`, `eslint-disable`, `.skip`, test supprimé, seuil baissé (`kit.config.ts`, budget perf / temps), `--no-verify`.
3. **Dépendances ajoutées** : justifiées (maintenue, utile, pas d'alternative déjà dans le monorepo) ?
4. **Conformité aux ADR cités** (KIT-NNNN dans `.kit/adr/` et ADR du projet dans `docs/adr/`).
5. **Tests** : couvrent-ils ce que la PR prétend ? cas manquants évidents ?
6. **Périmètre** : fichiers hors de ce que la PR / l'issue annonce.
7. **Validation visuelle Victor (UI / baselines)** — si la PR touche l’UI ou les captures de référence, **signaler** (ne pas merger sans) :
   - chemins typiques : `packages/ui/**`, `apps/web/**/ui-lab*`, tokens / thèmes CSS, `tests/ui-visual/**`, `tests/ui-visual/__screenshots__/**`, `docs/design/direction-v1.md`, `docs/design/visual-baselines.md`, workflow `ui-visual-baselines.yml` ;
   - toute régénération de PNG (workflow manuel **UI visual baselines** / diff sous `__screenshots__/`) = **validation visuelle Victor obligatoire** avant merge (ADR-0021 Historique) ; les PNG doivent venir de la **CI Linux**, pas d’un Mac local ;
   - dans le rapport : ajouter une ligne explicite « **Validation visuelle Victor** : requise | non applicable » ; si requise et absente du corps de PR / commentaires → gravité **bloquant**.

### 4. Rapport

Verdict unique : **OK** | **CORRECTIONS NÉCESSAIRES** | **BLOQUANT**.

Pour chaque problème :

- fichier + ligne
- gravité : **bloquant** | **important** | **mineur**
- explication en une phrase
- correction proposée

Puis : **ce qui n'a pas pu être vérifié** (diff trop large, ADR non cité, CI non relue, etc.).

### 5. Publier

1. Afficher le rapport **dans le chat** (prose normale).
2. Le publier en commentaire sur la PR :

```bash
gh pr comment <N> --body "…"
```

C'est la **seule** écriture autorisée.

## Format du commentaire PR

```markdown
## Revue pr-review — PR #<N>

**Verdict :** OK | CORRECTIONS NÉCESSAIRES | BLOQUANT

### Standards (Pocock)
…

### Spec (Pocock)
…

### Vérifications Phardev
1. Sécurité — …
2. Garde-fous — …
3. Dépendances — …
4. ADR — …
5. Tests — …
6. Périmètre — …
7. Validation visuelle Victor — requise | non applicable

### Problèmes
| Fichier | Ligne | Gravité | Explication | Correction proposée |
|---|---|---|---|---|
| … | … | bloquant \| important \| mineur | … | … |

### Non vérifié
- …
```

## Après la revue

La fenêtre REVUE **ne corrige pas** le code.

1. **Corrections** — uniquement dans la fenêtre d’**implémentation** (`start-issue` / chat auteur).
2. **Relecture** — quand l’auteur a poussé : relancer cette revue sur le **delta seulement** (nouveaux commits depuis le dernier commentaire), pas tout le diff initial.
3. **`revue-ok`** — **Victor uniquement** (jamais l’agent, jamais l’auteur). Si le verdict est OK et qu’un label `revue-ok` est requis (🔴 / UI), le signaler clairement dans le commentaire.
4. **Merge** — Victor. Puis message architecte type « `#<PR> mergée : nettoie le worktree…` » (voir `docs/methode/pilotage-multi-agents.md`).

## Pas ici

- Écrire ou corriger le code → `start-issue` / chat d'implémentation
- Pré-audit de jalon → `pre-audit`
- Ouvrir une PR → skill Pocock `pr` / fin de `start-issue`
