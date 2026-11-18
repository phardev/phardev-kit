# ADR-0028 — Skills externes et skills Phardev additionnels

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Les éditeurs publient désormais des skills officiels. Un skill tiers est un risque de chaîne d'approvisionnement (instructions + scripts exécutés).

## Décision

- **Uniquement des éditeurs de confiance** (éditeur officiel de l'outil ou Trail of Bits), copiés dans `.kit/skills/vendor/<éditeur>/` à un commit figé, relus avant ajout, mis à jour lors d'une récolte.
- **Skills Matt Pocock (méthode)** : source `github.com/mattpocock/skills` @ `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` → `.kit/skills/pocock/`, intacts. Liste retenue / non retenue : `docs/skills-catalog.md` (à valider en revue).
- Sélection Vercel (`github.com/vercel-labs/agent-skills`) :
  - **retenus (template)** : `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-react-native-skills` ;
  - **`web-design-guidelines`** : hors Lot 10 template (PR #31 / exception design) ;
  - **exclus** : `deploy-to-vercel`, `vercel-cli-with-tokens`, `vercel-optimize` (prod sur AWS, ADR-0009), `vercel-deploy-claimable`.
- Autres vendor (détail SHA / exclusions : `docs/skills-catalog.md` §2) :
  - Anthropic : `skill-creator` en **kit-only** (`skills/kit/`, jamais dans les projets générés) ; `frontend-design` hors Lot 10 template (PR #31) ;
  - Supabase : `supabase-postgres-best-practices` ;
  - Better Auth : **exclu** faute de licence publiée (à revérifier) ;
  - Expo (sélection, sans `eas-hosting`) ; AWS (`aws-iam`, `aws-serverless`, `aws-database`, `aws-cloudformation`) ; Currents (`playwright-best-practices`) ;
  - Trail of Bits (sélection sécurité sans `supply-chain-risk-auditor`, `static-analysis`, `insecure-defaults`).
- **`caveman`** : skill **Phardev** uniquement (ADR-0027) — aucune version externe (Pocock retiré d'upstream ; JuliusBrussee = éditeur non officiel).
- Skills Phardev additionnels : `scope-guard`, `recette`, `client-report`, `rgpd`, `incident`, `caveman`.
- SEO / marketing tiers (ex. `coreyhaines31/marketingskills`, `thisisahsaniqbal/nextjs-seo-audit`) : **hors socle** ; à évaluer pour le preset `site-public` (skill Phardev `seo`).
- Détail et sources : `docs/skills-catalog.md`.

## Conséquences

—

## Alternatives rejetées

- Installer directement avec `npx skills add` sans figer : rejeté (non reproductible, non relu).
- Figer `caveman` depuis Pocock ou JuliusBrussee : rejeté (absent / éditeur non officiel).

## Références

Harvest `docs/harvest/2026-11.md`.

## Historique

- **2026-11-18** — Lot 10 : copies figées vendor ; `skill-creator` kit-only ; Better Auth exclu (licence) ; exclusions ToB / design documentées dans le catalogue.
- **2026-11-11** — harvest 2026-11 : SHA Pocock `4ae2317…` ; sélection Vercel complétée (+ composition-patterns, RN v1.1, exclusions AWS) ; caveman = Phardev uniquement ; marketing/SEO hors socle.
- **2026-11-18 (exception Victor)** — ajout de deux **skills de design reconnus**, hors éditeurs officiels outil / Trail of Bits, sur **demande explicite** : `emil-design-eng` (`github.com/emilkowalski/skills` @ `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c`) et `make-interfaces-feel-better` (`github.com/jakubkrehel/make-interfaces-feel-better` @ `6d9f2f1df10e8ce2ae1708598a73b0506fb98794`), copiés dans `.kit/skills/vendor/<éditeur>/`. **Condition** : aucun script exécutable (relecture 2026-11-18 : markdown + métadonnée `agents/openai.yaml` uniquement). Ne pas généraliser cette exception.
- **2026-11-18 (exception Victor)** — ajout de deux **skills de design reconnus**, hors éditeurs officiels outil / Trail of Bits, sur **demande explicite** : `emil-design-eng` (`github.com/emilkowalski/skills` @ `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c`) et `make-interfaces-feel-better` (`github.com/jakubkrehel/make-interfaces-feel-better` @ `6d9f2f1df10e8ce2ae1708598a73b0506fb98794`), copiés dans `.kit/skills/vendor/<éditeur>/`. **Condition** : aucun script exécutable (relecture 2026-11-18 : markdown + métadonnée `agents/openai.yaml` uniquement). Ne pas généraliser cette exception.
