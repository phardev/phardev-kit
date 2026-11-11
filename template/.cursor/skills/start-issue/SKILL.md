---
name: start-issue
description: "Démarre le travail sur une issue GitHub : lit l'issue + docs d'AGENTS-core, utilise le worktree Cursor s'il existe sinon branche feature/<num>-<slug>, lance implement-spec, ouvre la PR (ne merge jamais), applique conditions d'arrêt et timebox, finit par le compte rendu standard. À utiliser pour « commence l'issue #N », « AFK sur #N ». Remplace issue-to-prompt. Ne pas pour découper un PRD (to-issues) ni pour un fix sans issue (tdd / diagnosing-bugs). Ne jamais appeler implement-spec seul. (KIT-0019, KIT-0027)"
---

# start-issue

Entrée unique pour exécuter **une** issue. Remplace `issue-to-prompt`. Ne pas appeler `implement-spec` seul (voir AGENTS-core « Skills d'entrée »).

## 1. Lire

Dans l'ordre (AGENTS-core) :

1. L'issue (contexte, critères, hors périmètre, risque, commentaires).
2. `GLOSSARY.md` et `.kit/GLOSSARY-kit.md`.
3. Si données touchées : `docs/data-model.md`.
4. ADR cités (KIT-NNNN et/ou `docs/adr/`).

## 2. Branche / worktree

- Si Cursor fournit déjà un **worktree** pour cette issue → l'utiliser.
- Sinon créer la branche `feature/<numéro>-<slug>` depuis `dev` (slug court tiré du titre).
- Une issue = un worktree = une PR vers `dev`. (KIT-0019)

## 3. Implémenter

Appeler le skill Pocock **`implement-spec`** pour cette issue (spec = corps de l'issue + critères).

Respecter TDD sur `packages/core`, garde-fous, et les non négociables d'AGENTS-core.

## 4. Garde-fous de session

Appliquer les **conditions d'arrêt** et la **timebox** d'AGENTS-core (3 tentatives même erreur / 1h30 → stop, push, expliquer le blocage dans la PR). (KIT-0027)

Zone 🔴 non prévue, contradiction glossaire/data-model, matrice, critère ambigu → s'arrêter et demander.

## 5. PR

Ouvrir la PR vers `dev` (brouillon puis ready si besoin). **Ne jamais merger** ni approuver sa propre PR. (KIT-0019)

## 6. Compte rendu

Dans la PR, en **prose normale** :

- **Fait**
- **Testé**
- **Pas fait**
- **Questions**
