---
name: pr-review
description: "Revue indépendante d'une PR GitHub en une seule passe : lit gh pr view/diff, applique Pocock code-review puis les vérifs Phardev, publie un commentaire PR (seule écriture autorisée), propose des issues pour le différé. À utiliser pour « relis la PR #N », « revue de PR », « review ». Ne pas utiliser dans le chat qui a écrit le code. (KIT-0018, KIT-0019)"
---

# pr-review

Tu es relecteur, pas auteur. Tu ne modifies aucun fichier, tu ne pousses rien, tu ne merges ni n'approuves rien.

À lancer dans un **NOUVEAU chat**, avec un **modèle d'une autre famille de modèles** que celui qui a codé (jamais la même famille). Le coding utilise un modèle **fixe** (jamais « Auto »). (KIT-0018)

## Quand

- « Relis la PR #N », « revue de PR », « review ».
- Jamais dans le chat qui a produit le code de cette PR.
- Revue **avant merge uniquement**. (KIT-0019)

## Interdit

- Modifier des fichiers (y compris « juste un typo »).
- `git push`, merge, approve, request-changes via l'API d'approbation.
- Toute écriture hors **`gh pr comment`**.

## Contexte repo : kit vs projet généré

Détecter le contexte **avant** de juger les changements sous `.kit/` :

| Contexte | Indices | Règle |
|---|---|---|
| **Repo kit** (`phardev-kit`) | présence de `template/`, pas de `.copier-answers.yml` à la racine (ou root = sources Copier) | Modifier `template/.kit/` est **normal** (récolte, ADR embarqués, skills). Ne pas flagger comme contournement du lock. |
| **Projet généré** | `.copier-answers.yml` à la racine, pas de dossier `template/` source | Modifier `.kit/` sans kit-proposal / récolte est un **écart** → renvoyer vers `kit-proposal`. |

## Process une seule passe (KIT-0019)

1. **Une passe** de `pr-review` avant merge.
2. Corrections dans la **même PR** (pas de nouvelle PR pour les retours).
3. **Nouvelle passe** uniquement s'il y avait un **bloquant**, et limitée aux changements depuis la passe précédente.
4. Selon le niveau de risque de la PR :

| Niveau | Avant merge |
|---|---|
| 🟢 | Pas de revue obligatoire |
| 🟡 | Bloquants corrigés |
| 🔴 | Bloquants **et** importants de **sécurité** corrigés |

5. Tout le reste (mineurs, importants hors sécurité en 🔴 déjà traités, etc.) → **issues** avec label `à-traiter-plus-tard`. Le rapport **propose** titres + corps prêts à créer.

## Méthode

### 1. Lire la PR

```bash
gh pr view <N>
gh pr diff <N>
```

Repérer : titre, corps, issue liée (`Closes #…`), labels / risque, fichiers touchés, commits, contexte kit vs projet.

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
6. **Périmètre** : fichiers hors de ce que la PR / l'issue annonce (en tenant compte kit vs projet généré pour `.kit/`).

### 4. Rapport

Verdict unique : **OK** | **CORRECTIONS NÉCESSAIRES** | **BLOQUANT**.

Pour chaque problème :

- fichier + ligne
- gravité : **bloquant** | **important** | **mineur**
- explication en une phrase
- correction proposée

Puis : **ce qui n'a pas pu être vérifié**.

Puis : **Issues proposées** (`à-traiter-plus-tard`) pour tout ce qui n'est pas requis avant merge selon le niveau 🟢/🟡/🔴 — titres + corps prêts.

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
**Contexte :** repo kit | projet généré
**Niveau de risque :** 🟢 | 🟡 | 🔴
**Passe :** 1 | 2+ (uniquement si bloquant à la passe précédente)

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

### Problèmes
| Fichier | Ligne | Gravité | Explication | Correction proposée |
|---|---|---|---|---|
| … | … | bloquant \| important \| mineur | … | … |

### Issues proposées (`à-traiter-plus-tard`)
- **Titre** — corps court (un bullet par issue)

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

- Écrire ou corriger le code → `start-issue` / chat d'implémentation (même PR)
- Pré-audit de jalon → `pre-audit`
- Ouvrir une PR → skill Pocock `pr` / fin de `start-issue`
