# Prompt Cursor — Session 1 : Lot 0 (repo et squelette du kit)

> À coller dans un agent Cursor ouvert sur le repo vide `phardev/phardev-kit`, après avoir déposé ce pack (`CONTEXT.md`, `docs/`).

---

Tu construis **phardev-kit**, le kit de méthode et de socle technique de Phardev. Avant toute chose, lis dans cet ordre :

1. `CONTEXT.md`
2. `docs/prd/PRD-phardev-kit-v1.md` (en entier)
3. `docs/adr/README.md`, puis les ADR 0001, 0002, 0003, 0019, 0020 et 0027

Ta mission pour cette session : **le Lot 0 uniquement** (PRD §6).

## Règles de la session

- **Ne lance jamais de serveur local** (localhost). Si c'est strictement nécessaire pour un test, arrête-le juste après et dis-le dans ton compte rendu.
- **Aucune base de données** dans cette session.
- Ne modifie pas `docs/adr/`, `docs/prd/` ni `CONTEXT.md`. Si tu vois une contradiction ou un manque, **arrête-toi et pose la question**.
- Aucune dépendance sans justification écrite (maintenue, utile, alternative existante).
- Travaille sur une branche `feature/lot-0-squelette`, ouvre une PR vers `dev`. Jamais de push sur `main`.

## Étapes — arrête-toi après chaque étape et attends mon « go »

**Étape 1 — Plan.** Propose l'arborescence exacte du repo `phardev-kit` (le kit lui-même) et celle du template Copier (le projet généré, PRD §7). Liste les questions Copier et leurs valeurs par défaut. Liste les fichiers que tu vas créer. **Stop.**

**Étape 2 — Template Copier.** Crée `copier.yml` et le dossier `template/` avec le minimum : `AGENTS.md`, `AGENTS.local.md`, `kit.config.ts`, `.kit/kit.lock`, `.kit/rules/AGENTS-core.md` (squelette, contenu au Lot 2), `package.json` racine pnpm + Turborepo, `apps/` et `packages/` conditionnels selon la réponse `apps`. **Stop.**

**Étape 3 — Verrouillage.** Écris le script qui compare les fichiers kit du projet à `kit.lock` (empreintes), et le test qui prouve qu'une modification sous `.kit/` le fait échouer avec le message « fais une kit-proposal ». **Stop.**

**Étape 4 — Test du kit.** Ajoute un workflow GitHub Actions (actions épinglées par SHA complet) qui génère un projet avec deux combinaisons (`web` seul ; `web+api+worker`), installe, lance lint + typecheck + le check de verrouillage. **Stop.**

**Étape 5 — Versionnage.** `CHANGELOG.md`, version `0.1.0`, et une courte section README « créer un projet / mettre à jour un projet ».

## Compte rendu de fin de session (obligatoire)

- **Fait** :
- **Testé** (commandes et résultats) :
- **Pas fait / reporté** :
- **Questions pour Victor** : notamment, sous quelle identité GitHub cette PR a-t-elle été ouverte ? (PRD §9, question 1)
