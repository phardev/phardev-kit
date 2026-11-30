# PRD — phardev-kit v1

- **Statut** : prêt pour découpage en issues
- **Date** : 2026-11-11
- **Propriétaire** : Victor Piamias (Phardev)
- **Décisions de référence** : `docs/adr/0001` à `0028`
- **Vocabulaire** : `CONTEXT.md`

---

## 1. Problème

Victor développe seul, avec des agents Cursor, des projets clients au forfait qui seront audités. La méthode actuelle (skills Matt Pocock, PRD → grill → issues → TDD) fonctionne pour la vitesse, mais :

- les invariants transverses (sécurité, isolation multi-tenant, perf, exploitation) ne sont portés par aucun mécanisme : les audits du projet audité antérieur (audit externe A 22/06/2026, audit externe B 18/05/2026) ont relevé des failles critiques **issues de process, pas de talent** ;
- la méthode existe en 4 variantes divergentes selon les repos ;
- les tests e2e montent à 45 minutes ;
- toutes les PR demandent la même attention à Victor, qui est le goulot.

Deux projets démarrent : **projet client B (mobile + API)** (1er décembre 2026, mobile + cockpit + API, intégrations API RH / recrutement / prélèvement) et **projet client A (plateforme commerciale multi-tenant)** (1er janvier 2027, refonte d'projet-legacy pour un client multi-tenant, sera ré-audité).

## 2. Objectif

Un kit unique, versionné, qui génère et met à jour chaque projet Phardev avec la méthode, le socle de sécurité, l'infra AWS, la CI et les skills — et qui s'améliore à chaque projet.

## 3. Définition de « fini » pour la v1.0

Le kit **v1.0.0** est publié quand le **premier projet réel** généré depuis le kit a passé son **premier pré-audit sans finding critique ni élevé**.

Critères de qualité du kit (hors publication du tag) :

1. pré-audit sans finding critique ni élevé (critère de publication ci-dessus) ;
2. **CI de PR en moins de 10 minutes** (cible 3–5) ;
3. ~~se déploie en une commande dans un compte AWS vierge~~ — **reporté au Lot 8** (voir Historique) ;
4. passe une **revue par un modèle d'une autre famille de modèles** que celui qui l'a codé.

## 4. Utilisateurs

| Utilisateur | Besoin |
|---|---|
| Victor | créer un projet en minutes ; ne relire que l'intention et les zones 🔴 ; prouver la qualité aux clients et auditeurs |
| Agents de code (Cursor) | règles claires, garde-fous qui bloquent les erreurs, skills par étape |
| Modèle relecteur externe | même règles et même grille que les agents |
| Clients / auditeurs | comptes, code et rapports transférables et vérifiables |

## 5. Périmètre

### v1.0 — avant le 1er décembre 2026

- Repo `phardev-kit` + template Copier + `kit.lock` + check de verrouillage
- Couche méthode : AGENTS-core, squelette `docs/`, skills Pocock figés, skills Phardev du cycle
- Grille de pré-audit
- Preset `web + api + worker` : Next.js + Hono + Drizzle + RDS + Better Auth + SST
- Socle de sécurité en code (ADR-0006, 0007, 0008, 0012, 0014)
- Stratégie de tests rapides (ADR-0015) et seed de perf (ADR-0016)
- Moteur d'intégrations (outbox, webhooks, fakes)
- CI de référence + bootstrap de compte AWS (déploiement « une commande » → Lot 8)
- Design tokens + composants shadcn de base + pattern one-button
- Skills externes figés (ADR-0028)
- Validation v1.0 sur le **premier projet réel** (pas de projet test dédié)

### v1.1 — pendant le setup du projet client B (mobile + API) (S1–S2)

- Preset `mobile` (Expo / EAS / Maestro), skill `mobile-guide`
- Registre UI web + mobile complet, patterns d'écrans
- Récolte des premières `kit-proposals`

### v1.2 — avant le projet client A (plateforme commerciale multi-tenant) (1er janvier 2027)

- Récolte du projet client B (mobile + API)
- Intake mode référence appliqué à la démo du projet client A (plateforme commerciale multi-tenant)
- Composants one-button issus de la démo

### Hors périmètre v1

- Mode `brownfield` construit (fiche seulement)
- Preview par PR sur AWS
- Preset `site-public` / SEO (fiche + skill plus tard)
- Réplique en lecture, Redshift

## 6. Lots de travail

Chaque lot est découpé en issues avec le skill `to-issues`. Le niveau de risque indiqué est celui du lot ; il sera recalculé par fichier.

### Lot 0 — Repo et squelette du kit · 🟡
**Dépend de** : —
- Repo `phardev/phardev-kit`, licence privée, GitHub Team, rulesets, identité bot pour les agents (à vérifier : sous quelle identité Cursor ouvre les PR).
- Template Copier avec questions : `project_name`, `hosting` (`client|phardev`), `apps` (`web`, `api`, `worker`, `mobile`), `domain`, `preset_site_public`.
- Arborescence générée (voir §7), `kit.lock`, `kit.config.ts`.
- Check CI « fichiers kit inchangés » contre `kit.lock`.
- CHANGELOG + semver.

**Critères d'acceptation**
- `copier copy` produit un projet qui installe et passe lint + typecheck.
- Modifier un fichier sous `.kit/` dans le projet fait échouer la CI avec le message « fais une kit-proposal ».
- `copier update` d'une version à la suivante ouvre des conflits lisibles.

### Lot 1 — Récolte de l'existant · 🟢
**Dépend de** : Lot 0
- Lire `projet-legacy/AGENTS.md`, `phardev-monorepo/AGENTS.md` et `docs/agents/`, `phardev-starter/.claude/skills/`, `projet-vitrine/.agents/skills/`, `projet-legacy/.cursor/skills/`.
- Produire `docs/harvest/2026-11.md` : ce qu'on garde, ce qu'on jette, les contradictions à ne pas reproduire.

**Critères** : chaque règle d'AGENTS-core (Lot 2) cite sa source ou l'ADR qui la justifie.

### Lot 2 — Couche méthode · 🟡
**Dépend de** : Lot 1
- `.kit/rules/AGENTS-core.md` (ADR-0027), `AGENTS.md` racine, `AGENTS.local.md` vide commenté.
- Squelette `docs/` : `CONTEXT.md`, `adr/`, `prd/`, `data-model.md`, `integrations/`, `runbooks/`, `reference/`, `kit-proposals/`, `agents/triage-labels.md`.
- Alias glossaire : `GLOSSARY.md` d'une ligne → `CONTEXT.md` (skills Pocock intacts, ADR-0027).
- Skills Pocock copiés à un commit figé (`4ae2317ddb22b046e26455e4f9c9b3aaaf62212d`) dans `.kit/skills/pocock/` — sélection « Retenus » du catalogue.
- Exposition automatique des skills dans `.cursor/skills/` et `.claude/skills/`.
- Skills Phardev du cycle : `caveman`, `intake`, `data-model`, `adr`, `to-issues` (avec risque + dépendances), `issue-to-prompt`, `security-baseline`, `integration`, `ui-patterns`, `kit-proposal`, `kit-harvest`, `scope-guard`, `recette`, `client-report`.
- Modèles d'issue et de PR (compte rendu de session standard).

**Critères**
- Chaque skill a une description qui déclenche correctement (testé avec `skill-creator`).
- Un agent lancé sur une issue du projet test suit AGENTS-core sans rappel.

### Lot 3 — Grille de pré-audit · 🟡
**Dépend de** : Lot 0
- `.kit/pre-audit/grille.yaml` : chaque finding des deux rapports + OWASP A01–A10 → règle `PA-<domaine>-NN`, origine, mode de vérification (🤖 / 🔍 / 👤), commande ou check associé.
- Skill `pre-audit` : déroule la grille, produit un rapport au format « criticité / preuve / correction » (audit externe A).
- Skill `prod-ready` : checklist ADR-0023, avec scripts de vérification AWS.

**Critères** : 100 % des findings critiques et élevés des deux rapports ont une règle ; ≥ 60 % des règles sont en 🤖.

### Lot 4 — Socle données et sécurité · 🔴
**Dépend de** : Lot 0
- `packages/db` : Drizzle, 5 schémas Postgres, rôles `migrator` / `app` / `lecture`, helpers RLS, helpers de classification (`sensible()`, `personnel()`…), chiffrement KMS des champs `sensible`, table `audit.audit_log` en ajout seul.
- Linter de schéma (ADR-0005) en CI.
- `packages/core` : `defineAction`, fichier de permissions, liste blanche publique, contexte de transaction (`SET LOCAL`), pagination, limites de payload, timeouts.
- `packages/auth` : Better Auth + plugins, socle ADR-0006.
- Validation Zod de l'environnement au démarrage, sans valeur par défaut pour les secrets.
- Redaction pino générée depuis la classification.

**Critères**
- Une action sans permission ne compile pas.
- Une colonne sans classe, un `*_id` sans FK, une table `*_test` ou `backup_*` font échouer la CI.
- Le test d'isolation à 2 tenants passe en accès direct avec le rôle `app`.
- `session.update({ twoFactorEnabled: true })` côté client n'a aucun effet (régression F-02).

### Lot 5 — Tests rapides et perf · 🟡
**Dépend de** : Lot 4
- Harnais Vitest : base modèle, `CREATE DATABASE … TEMPLATE` par worker, transactions annulées, Postgres de test optimisé.
- Génération de la matrice actions × rôles ; échec si une action n'a pas d'entrée.
- Harnais Playwright : `storageState` par rôle, données par API, `next build && next start`, tags `@smoke`, `--only-changed`, sharding de nuit, axe, captures 3 largeurs.
- Générateur de seed « volume réel », budgets p95, vérification `EXPLAIN`, compteur de requêtes (N+1).
- Script k6 de référence.

**Critères** : sur le projet test, boucle TDD < 5 s, CI de PR < 5 min, échec automatique au-delà de 10 min.

### Lot 6 — Intégrations · 🔴
**Dépend de** : Lot 4
- Moteur : tables outbox et événements entrants, worker avec retries, file des échecs, rejeu.
- Modèle d'adaptateur `packages/integrations/_template` (client Zod, fake, test de contrat).
- Check CI : fiche `docs/integrations/<service>.md` présente.

**Critères** : un appel sortant survit à une panne simulée du service ; un webhook reçu deux fois n'est traité qu'une fois.

### Lot 7 — CI de référence · 🔴
**Dépend de** : Lots 4, 5
- Workflows : PR (lint, typecheck, intégration, e2e smoke, gitleaks, osv-scanner, Semgrep, headers / CSP, check kit, calcul du niveau de risque, merge auto 🟢), nuit (suite complète, ZAP, Prowler, perf), release (`dev` → `main`, approbation, déploiement prod).
- Actions épinglées par SHA, Renovate (dépendances + PR `copier update`).
- `CODEOWNERS` généré pour les chemins 🔴.
- Skill `pr-review` (nouveau chat, autre famille de modèles) ; revue approfondie sur 🔴 (ADR-0018).

**Critères** : une PR qui ne touche que `apps/web/components/` est mergée seule ; une PR qui touche `packages/db/migrations/` exige la revue de Victor.

### Lot 8 — Infra AWS · 🔴
**Dépend de** : Lot 0
- Bootstrap de compte (mode `client` et `phardev`) : Organization, comptes, IAM Identity Center + MFA, rôle OIDC GitHub, CloudTrail, budgets et alertes de coût.
- Stack SST : Next.js (OpenNext), Hono / worker sur Fargate, RDS en sous-réseau privé, NAT + IP Elastic optionnel, WAF, KMS, S3 Object Lock, SSM, CloudWatch, sauvegardes 14 j.
- Script de test de restauration mensuel.
- Runbooks de référence.
- **§3.3** : déploiement en une commande dans un compte AWS vierge (critère reporté depuis la définition de fini v1.0).

**Critères** : déploiement en une commande dans un compte vierge ; `prod-ready` vert sur le premier projet réel.
**Action humaine** : Victor crée l'Organization sandbox Phardev et valide chaque premier déploiement.

### Lot 9 — UI de base · 🟢
**Dépend de** : Lot 0
- Tokens sémantiques + thème par défaut + thème exemple.
- Registre shadcn web : composants de base + pattern one-button avec ses 4 états.
- Lint « pas de valeur en dur ».

### Lot 10 — Skills externes · 🟡
**Dépend de** : Lot 2
- Copier dans `.kit/skills/vendor/` la sélection de `docs/skills-catalog.md`, à un commit figé, après relecture.
- Noter dans le catalogue le commit et la date de relecture.

### Lot 11 — Projet test et validation · ~~🔴~~ (remplacé)
**Remplacé** : pas de projet test dédié. La validation v1.0 se fait sur le **premier projet réel** généré depuis le kit ; **v1.0.0** est publiée après son premier pré-audit sans finding critique ni élevé. Le critère §3.3 (déploiement AWS) est porté par le **Lot 8**.

## 7. Arborescence d'un projet généré

```
mon-projet/
├── AGENTS.md                 → lit .kit/rules/AGENTS-core.md puis AGENTS.local.md
├── AGENTS.local.md
├── kit.config.ts             points d'extension
├── .kit/                     VERROUILLÉ
│   ├── kit.lock
│   ├── rules/AGENTS-core.md
│   ├── skills/{pocock,phardev,vendor}/
│   ├── pre-audit/grille.yaml
│   └── ci/
├── .cursor/skills  .claude/skills   (exposés depuis .kit/skills)
├── .github/{workflows,CODEOWNERS,ISSUE_TEMPLATE,pull_request_template.md}
├── apps/{web,api,worker,mobile}
├── packages/{core,db,auth,integrations,ui,config}
├── infra/                    stack SST
└── docs/
    ├── CONTEXT.md  data-model.md
    ├── adr/  prd/  integrations/  runbooks/
    ├── reference/            VERROUILLÉ (intake)
    ├── kit-proposals/
    └── agents/triage-labels.md
```

## 8. Planning indicatif

| Jour | Lots |
|---|---|
| J1 | Décisions (fait) · Lot 0 |
| J2 | Lots 1, 3, 9 en parallèle |
| J3 | Lot 2, Lot 4 (début) |
| J4 | Lot 4, Lot 8 (+ action humaine AWS) |
| J5 | Lots 5, 6, 10 |
| J6 | Lot 7 |
| J7 | (Lot 11 remplacé) → rc.1 ; v1.0.0 après pré-audit du 1er projet réel |

## 9. Questions ouvertes

1. Sous quelle identité GitHub les agents Cursor ouvrent-ils leurs PR ? (Lot 0 — bloque CODEOWNERS)
2. Liste exacte des skills Pocock à figer (Lot 2) : proposition dans `docs/harvest/2026-11.md` §4.2 et sélection « Retenus » / « Non retenus » dans `docs/skills-catalog.md` §1 — **à valider en revue**.
3. Quel fournisseur pour le modèle relecteur externe, et via quel outil (Lot 7 / ADR-0018) ?
4. AIPD du projet client B (mobile + API) : à confirmer avec l'avocat du projet client B (mobile + API) (skill `rgpd`).

## 10. Risques

| Risque | Parade |
|---|---|
| Kit trop long à construire avant le 1er décembre | v1.0 strictement limitée au §5 ; mobile et registre complet en v1.1 |
| RLS qui dégrade la perf | budgets p95 sur seed volume réel dès le Lot 5 |
| Agents qui contournent les garde-fous | détection CI de `@ts-ignore` / `.skip` / `eslint-disable`, revue 🔴 imposée |
| Skills externes compromis | commit figé, relecture, éditeurs de confiance uniquement |

## Historique

- **2026-11-18** — Lot 11 remplacé : pas de projet test ; validation de la v1.0 sur le **premier projet réel** généré depuis le kit. Critère **§3.3** (déploiement AWS en une commande) reporté au **Lot 8**. Publication de **v1.0.0** quand ce projet aura passé son premier pré-audit **sans finding critique ni élevé**. Tag intermédiaire **v1.0.0-rc.1** = état du kit à cette date. (demande Victor)

