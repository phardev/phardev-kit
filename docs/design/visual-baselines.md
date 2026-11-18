# Baselines visuelles `/ui-lab`

Captures Playwright (`toHaveScreenshot`) du laboratoire UI du template.  
**Source de vérité = Linux CI** (image officielle Playwright figée), jamais le Mac local.

Toute dérive au-delà du seuil sur une PR → échec CI.

## Périmètre

| Cible | États | Largeurs |
|---|---|---|
| Onglet **Composants** (`ui-lab-components`) | — | 375 · 768 · 1440 |
| Écrans de référence (`ui-lab-screen-<id>`) : shell, list, form, import, dashboard | empty · loading · ready · error | 375 · 768 · 1440 |

- Animations désactivées (`reducedMotion: reduce` + `animations: "disabled"`).
- Polices attendues via `document.fonts.ready` avant capture.
- Suite : **un test Playwright par largeur** (composants + tous les écrans×états sur la même page) — évite 60+ navigations.
- Fichiers : `tests/ui-visual/__screenshots__/ui-lab.visual.spec.ts/*.png` (**commités**, produits en CI).
- Le commit bot (`GITHUB_TOKEN`) **ne relance pas** la CI de PR : pousser un commit suivant sur la branche (ou re-run workflow) pour lancer `Compare /ui-lab visual baselines`.

## Seuil

Config : `playwright.ui-visual.config.ts` → `expect.toHaveScreenshot` :

- `maxDiffPixelRatio: 0.02` (2 % des pixels)
- `threshold: 0.15` (tolérance YIQ par pixel)

Au-delà → le test échoue.

## Comparer (CI de PR — automatique)

Le job `kit` de `kit-self-test.yml` exécute (après `pnpm test`, DB encore up via `PHARDEV_SKIP_DB_TEST_DOWN=1`) :

```bash
pnpm test:ui:visual
```

Chromium = extraction de la même image Playwright que la génération.  
**Jamais** `--update-snapshots` dans la CI de PR.

## Mettre à jour la baseline (volontaire — workflow manuel uniquement)

1. **Validation visuelle Victor** via `pnpm ui:preview` (obligatoire avant / juste après — ADR-0021).
2. Sur la branche concernée, déclencher un workflow manuel (`workflow_dispatch`) :
   - **Kit self-test** → Run workflow → cocher `update_baselines` (et `commit_baselines`, défaut true) → branche = la feature
   - ou **UI visual baselines** (même job) une fois ce workflow présent sur la branche par défaut
   - Chromium extrait de l’image figée `mcr.microsoft.com/playwright:v1.56.1-jammy` ; génération sur le runner Linux (pnpm/next hors conteneur) ; commit / push + artefact `ui-lab-visual-baselines`
3. Vérifier que le commit de baselines apparaît sur la branche, puis que la CI de PR (`Compare /ui-lab visual baselines`) est verte.

Ne **pas** régénérer les PNG sur un Mac pour les committer : le rendu diverge (fonts / anti-aliasing).  
`pnpm test:ui:visual:update` reste disponible pour le debug local uniquement — ce n’est **pas** la source de vérité.

## Alignement Lot 7 (job `visual` des projets générés)

Même contrat que `template/.github/workflows/ci.yml` → job `visual` :

- génération des baselines **uniquement** en CI Linux (`workflow_dispatch`), jamais sur Mac ;
- comparaison seule sur les PR ;
- **une capture manquante compte comme une différence** (échec CI ; sur projet généré → label `captures-diff` + `revue-ok` requis).

Les PNG `/ui-lab` du kit (`tests/ui-visual/__screenshots__/`) sont la référence design ; les PNG `e2e/**/snapshots*` des projets générés sont la référence produit.

## Port / prérequis (debug local)

```bash
export PHARDEV_DB_TEST_PASSWORD=…
pnpm db:test:up
pnpm test:ui:visual          # compare seulement
pnpm db:test:down
```

Serveur de capture : `http://127.0.0.1:4173` (`UI_VISUAL_PORT` pour surcharger).  
La DB jetable doit être **déjà up** : `scripts/ui-visual-webserver.mjs` ne la démarre pas.
