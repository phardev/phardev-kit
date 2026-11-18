---
name: start-issue
description: "Démarre le travail sur une issue GitHub : vérifie ready-for-agent et les bloqueurs, lit l'issue + docs AGENTS-core, worktree Cursor ou branche feature/<num>-<slug>, lance implement-spec, lint/typecheck/tests locaux (packages touchés, ≤2 workers), ouvre la PR avec Closes #<n> (ne merge jamais), timebox, CR standard. À utiliser pour « commence l'issue #N », « AFK sur #N ». Remplace issue-to-prompt. Ne pas pour découper un PRD (to-issues) ni pour un fix sans issue. Ne jamais appeler implement-spec seul. (KIT-0019, KIT-0027)"
---

# start-issue

Entrée unique pour exécuter **une** issue. Remplace `issue-to-prompt`. Ne pas appeler `implement-spec` seul (voir AGENTS-core « Skills d'entrée »).

## 0. Préconditions (avant de coder)

Sinon → **stop** et expliquer :

- label **`ready-for-agent`** présent ;
- aucune issue listée en **« bloquée par »** encore ouverte.

## 1. Lire

Dans l'ordre (AGENTS-core) :

1. L'issue (contexte, critères, hors périmètre, risque, commentaires).
2. `GLOSSARY.md` et `.kit/GLOSSARY-kit.md`.
3. `AGENTS.local.md` (règles propres au projet).
4. Si données touchées : `docs/data-model.md`.
5. ADR cités (KIT-NNNN et/ou `docs/adr/`).

## 2. Branche / worktree

- Si Cursor fournit déjà un **worktree** pour cette issue → l'utiliser.
- Sinon créer la branche `feature/<numéro>-<slug>` depuis `dev` (slug court tiré du titre).
- Une issue = un worktree = une PR vers `dev`. (KIT-0019)

## 3. Implémenter

Modèle de coding **fixe** (jamais « Auto ») — AGENTS-core / KIT-0018.

Appeler le skill Pocock **`implement-spec`** pour cette issue (spec = corps de l'issue + critères).

Respecter TDD sur `packages/core`, garde-fous, et les non négociables d'AGENTS-core.

## 4. Garde-fous de session

Appliquer les **conditions d'arrêt** et la **timebox** d'AGENTS-core (3 tentatives même erreur / 1h30 → stop, push, expliquer le blocage dans la PR). (KIT-0027)

Zone 🔴 non prévue, contradiction glossaire/data-model, matrice, critère ambigu → s'arrêter et demander.

## 5. Avant la PR (tests locaux)

En local, **uniquement** :

- lint + typecheck + tests des **packages touchés** ;
- **2 workers maximum**.

**Ne pas** lancer en local : suite complète du monorepo, `generate-local`, builds Next, e2e — c'est le rôle de la **CI**. (KIT-0015)

`generate-local` en local seulement pour **déboguer un échec de CI** lié au template.

Jamais deux agents qui lancent des tests en même temps sur la même machine / le même checkout.

Corriger les échecs locaux avant d'ouvrir ou de pousser la PR.

## 6. PR

Ouvrir la PR vers `dev` (brouillon puis ready si besoin). Corps / description : **`Closes #<numéro>`**. **Ne jamais merger** ni approuver sa propre PR. (KIT-0019)

## 7. Compte rendu

Dans la PR, en **prose normale** :

- **Fait**
- **Testé** — vérifications locales légères + résultat de la CI
- **Pas fait**
- **Questions**
