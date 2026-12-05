# ADR-0027 — Règles des agents et catalogue de skills

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Skills éparpillés entre `.claude/`, `.agents/` et `.cursor/` ; deux outils (Cursor et le modèle de pré-audit) doivent lire les mêmes règles.

## Décision

- Format neutre : `AGENTS.md` → `.kit/rules/AGENTS-core.md` → `AGENTS.local.md`. Skills dans `.kit/skills/`, exposés automatiquement dans `.cursor/skills/` et `.claude/skills/` (copies **versionnées**, byte-identiques à la source ; `expose-skills` no-op si déjà alignées ; `check-skills-exposure` échoue si divergence — #126 / 041).
- Skills Matt Pocock intacts dans `.kit/skills/pocock/`, version figée ; adaptations = skills Phardev complémentaires.
- Vocabulaire projet : **`GLOSSARY.md`** à la racine (lu et écrit par les skills Pocock, intacts). Alias : `CONTEXT.md` d'une ligne → `GLOSSARY.md`. Vocabulaire kit embarqué : `.kit/GLOSSARY-kit.md` (copie figée du `CONTEXT.md` du repo kit).
- Communication concise : skill Phardev **`caveman`** (Lot 2) — ni version Pocock (retirée d'upstream), ni JuliusBrussee (éditeur non officiel, ADR-0028). Niveaux `lite` (défaut) et `full` uniquement ; concis seulement dans le chat ; **prose normale obligatoire** pour comptes rendus de session et descriptions de PR, ADR/PRD/docs, contenu client, erreurs citées, et toute étape touchant une base, un déploiement, un secret ou une action irréversible ; le code n'est jamais affecté ; adapté au français.
- Relais inter-sessions : **commentaire** sur l'issue ou la PR ; pas de dossier `docs/handoffs/` (ADR-0019).
- **Règles non négociables** (AGENTS-core) :
  - ne jamais lancer le serveur local (sauf strict besoin de test, arrêté juste après) ;
  - migrations / écritures uniquement sur bases jetables ; staging / prod jamais ;
  - jamais de push sur `main` ; une issue = une PR vers `dev` ;
  - TDD sur `core` ;
  - ne jamais affaiblir un garde-fou (`@ts-ignore`, `eslint-disable`, `.skip`, suppression de test) sans justification écrite ;
  - ne jamais modifier `.kit/` ni `docs/reference/` → `kit-proposal` ;
  - pas de nouvelle dépendance sans justification ;
  - s'arrêter et demander : contradiction avec data-model / GLOSSARY, changement de matrice, critère ambigu, zone 🔴 non prévue ;
  - **timebox** : après 3 tentatives échouées sur la **même erreur** ou 1h30 sur une issue → stop, push, expliquer le blocage dans la PR ;
  - **go Victor** avant tout travail sur une issue : explication en langage simple (quoi, comment, pourquoi, ce que ça change pour l'utilisateur ou la sécurité), questions éventuelles, plan technique, puis stop jusqu'au go ;
  - compte rendu de fin de session standard (dans la PR), avec **guide de test manuel** pour Victor (comptes, pages, attendu, refus) ; si rien n'est visible à l'écran, le dire et expliquer ce que les tests automatiques prouvent.
- Étapes de la méthode (référentiel pour le catalogue de skills) :

| Étape | Rôle |
|---|---|
| démarrage | setup repo, intake, config skills |
| conception | grill, domaine, spec, prototype, modèle |
| découpage | tickets, triage, dépendances |
| dev | TDD, implémentation, diagnostic |
| revue | pr-review (wrap code-review), PR |
| jalon | recette, pré-audit |
| prod | mise en prod, incident, runbook |
| kit | kit-proposal, récolte |
| tout le projet | garde-fous transverses (scope, relais) |

- Ordre de priorité : décisions du kit (ADR) > AGENTS.local > skills externes.
- Catalogue complet : `docs/skills-catalog.md` (ADR-0028).

## Conséquences

—

## Alternatives rejetées

—

## Références

A06-2021-03. Harvest `docs/harvest/2026-11.md`.

## Historique

- **2026-12-05** — récolte rc.10 : copies exposées versionnées et stables (`expose-skills` no-op si identiques ; check CI si divergence) — #126 / kit-proposal 041.
- **2026-11-20** — demande Victor : go obligatoire avant tout travail sur une issue (explication simple + questions + plan) ; guide de test manuel obligatoire en fin de PR (modèle PR + `start-issue` + AGENTS-core).
- **2026-11-11** — harvest 2026-11 : timebox ; alias `GLOSSARY.md` → `CONTEXT.md` ; caveman Phardev ; handoffs = commentaire issue/PR ; tableau des étapes de la méthode.
- **2026-11-11** — relecture Pocock 2b : `domain-modeling` écrit `GLOSSARY.md` ; inversion — `GLOSSARY.md` = vocabulaire projet, `CONTEXT.md` = alias ; kit embarqué `.kit/GLOSSARY-kit.md` ; `setup-matt-pocock-skills` et `handoff` retirés des retenus ; `grilling` ajouté.
- **2026-11-11** — étape revue : `pr-review` (wrap `code-review`) remplace Bugbot (ADR-0018).
