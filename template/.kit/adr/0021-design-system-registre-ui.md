# ADR-0021 — Design system et registre UI

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Style « one-button » réutilisé, mais chaque client a sa charte. Audit : tests sur 375 / 768 / 1440 px, défauts responsive.

## Décision

- **Design tokens sémantiques** en source unique → variables CSS Tailwind (web) + config NativeWind (mobile). Un thème par client.
- **Deux registres au format shadcn** : web (shadcn/ui + composants maison) et mobile (react-native-reusables + composants maison). Les composants sont **copiés** dans le projet ; les améliorations remontent par `kit-proposal`.
- **Patterns d'écrans** documentés : one-button, liste paginée + filtres, import avec aperçu et erreurs ligne par ligne, tableau de pilotage, formulaire Zod partagé client / serveur. **4 états obligatoires** : chargement, vide, erreur, succès.
- Vérifications : axe (WCAG AA) dans les e2e smoke, captures sur 375 / 768 / 1440 px avec comparaison visuelle sur PR 🟡 / 🔴, lint interdisant les valeurs en dur hors tokens.
- v1.0 : tokens + composants shadcn de base + pattern one-button. Registre complet pendant le projet client B (mobile + API) (v1.1).

## Conséquences

—

## Alternatives rejetées

- Librairie de composants importée : rejetée (blocage au premier besoin spécifique).

## Références

§3.6 Responsive / UX mobile (audit externe A).

## Historique

- **2026-11-21** — Thème actif projet via `kitConfig.ui.activeTheme` (#76 / kit-proposal 010) : CSS généré depuis un fichier sous `packages/ui/src/project/` (prioritaire) ou thème kit ; ui-lab conserve les démos multi-thèmes inline (`exampleTheme` + `themeToTokenStyle`).
- **2026-11-19** — Projets : plus de job CI `visual` / `captures-diff`. Validation UI = Victor en local ; chemins `apps/*/app/**`, `apps/*/components/**`, `packages/ui/**` → `revue-ok` obligatoire (pas d'automerge). Captures / baselines inchangées dans le **repo kit** (`ui-lab`). (retour premier projet, kit-proposal 003)
- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11 (Lot 9 UI)** — direction visuelle v1 figée (`docs/design/direction-v1.md`) : thème défaut **Phardev oklch**, thème `example` = override `primary*` uniquement, typo **Geist**, EmptyState one-button, DatePicker v1.0, motion CSS uniquement.
- **2026-11 (Lot 9 UI v1.1)** — direction **« tactile et aéré »** validée par Victor (`docs/design/direction-v1.md` §8) : palette **Phardev** inchangée (`primary*` / `brandAccent`), **Geist**, motion CSS (ease-out, press `scale(0.97)`, &lt; 300 ms), one-button / EmptyState, surfaces blanches 16–24 px, ombres douces, contrôles pilule, `Table density` comfortable par défaut / compact opt-in. Remplace la densité Comptoir. **Règle merge** : toute PR qui touche l’UI (`packages/ui`, `/ui-lab`, tokens, thèmes, écrans de référence) ou les **baselines** (`tests/ui-visual/__screenshots__/`) exige une **validation visuelle Victor** avant merge. Les baselines sont **générées en CI Linux** (workflow manuel `ui-visual-baselines`, image Playwright officielle figée) ; toute mise à jour de baseline = validation visuelle **obligatoire** (voir `docs/design/visual-baselines.md`).
