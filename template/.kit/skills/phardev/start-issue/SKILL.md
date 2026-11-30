---
name: start-issue
description: "Démarre le travail sur une issue GitHub : vérifie ready-for-agent et les bloqueurs, lit l'issue + docs AGENTS-core, go Victor (explication simple + questions + plan, stop), worktree Cursor ou branche feature/<num>-<slug>, lance implement-spec, pnpm ci:local avant PR (rapport collé, un agent à la fois), ouvre la PR avec Closes #<n> + guide de test manuel (ne merge jamais), timebox, CR standard. À utiliser pour « commence l'issue #N », « AFK sur #N ». Remplace issue-to-prompt. Ne pas pour découper un PRD (to-issues) ni pour un fix sans issue. Ne jamais appeler implement-spec seul. (KIT-0019, KIT-0027)"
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

## 2. Go Victor (obligatoire — avant tout travail)

**Avant** toute branche, worktree, code ou test : message à Victor en **langage simple, sans jargon** :

1. **Quoi** — ce qu'on va faire.
2. **Comment** — l'approche prévue.
3. **Pourquoi** — l'intérêt.
4. **Ce que ça change** — pour l'utilisateur et/ou la sécurité.
5. **Questions** éventuelles à Victor (sinon : aucune).
6. **Plan technique** — étapes concrètes une fois le go donné.

Puis **stop** et attendre son go. Pas d'implémentation ni de branche avant. (AGENTS-core)

## 3. Branche / worktree

- Chemin fixe : **`~/Desktop/<repo>-<N>`** (N = numéro d’issue). Créer ce worktree s’il n’existe pas ; y travailler (pas dans le clone principal si d’autres fenêtres sont actives). Voir `docs/methode/pilotage-multi-agents.md`.
- Si Cursor fournit déjà un **worktree** pour cette issue → l'utiliser (idéalement le chemin Desktop ci-dessus).
- Sinon créer la branche `feature/<numéro>-<slug>` depuis `dev` (slug court tiré du titre) dans ce worktree.
- Une issue = un worktree = une PR vers `dev`. (KIT-0019)
- **Après merge** (message architecte « `#PR mergée : nettoie le worktree…` ») : supprimer le dossier Desktop et la branche locale.

## 4. Implémenter

Modèle de coding **fixe** (jamais « Auto ») — AGENTS-core / KIT-0018.

Appeler le skill Pocock **`implement-spec`** pour cette issue (spec = corps de l'issue + critères).

Respecter TDD sur `packages/core`, garde-fous, et les non négociables d'AGENTS-core.

## 5. Garde-fous de session

Appliquer les **conditions d'arrêt** et la **timebox** d'AGENTS-core (3 tentatives même erreur / 1h30 → stop, push, expliquer le blocage dans la PR). (KIT-0027)

Zone 🔴 non prévue, contradiction glossaire/data-model, matrice, critère ambigu → s'arrêter et demander.

## 6. Avant la PR (`pnpm ci:local`)

Avant d'ouvrir **ou** de mettre à jour une PR :

1. Lancer **`pnpm ci:local`** (verrou **par projet** ; sur petite machine : **un seul** `ci:local` lourd à la fois).
2. Corriger tout échec jusqu'à rapport **vert**.
3. Coller le rapport Markdown (SHA, contrôles OK/KO, risque, durée) dans la PR.

Victor ne merge que si le rapport est vert et porte sur le **dernier commit**. (KIT-0015, KIT-0017)

Le script couvre lint / typecheck / knip / budgets / guardrails / security / tests packages touchés (≤ 2 workers) / risque. **Pas** : suite complète, build Next, e2e.

## 7. PR

Ouvrir la PR vers `dev` (brouillon puis ready si besoin). Corps / description : **`Closes #<numéro>`** + sections du modèle de PR (explication, guide de test manuel, **rapport `ci:local`**, etc.). **Ne jamais merger** ni approuver sa propre PR. (KIT-0019)

## 8. Compte rendu

Dans la PR, en **prose normale** :

- **Explication** — quoi / comment / pourquoi / ce que ça change (langage simple)
- **Fait**
- **Testé** — rapport `pnpm ci:local` collé (vert, dernier commit)
- **Guide de test manuel** — comptes, pages / écrans, résultat attendu, ce qui doit être **refusé** ; si rien n'est visible à l'écran : le dire et expliquer ce que les tests automatiques prouvent
- **Pas fait**
- **Questions**
