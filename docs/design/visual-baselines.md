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
- Fichiers : `tests/ui-visual/__screenshots__/ui-lab.visual.spec.ts/*.png` (**commités**, produits en CI).

## Seuil

Config : `playwright.ui-visual.config.ts` → `expect.toHaveScreenshot` :

- `maxDiffPixelRatio: 0.02` (2 % des pixels)
- `threshold: 0.15` (tolérance YIQ par pixel)

Au-delà → le test échoue.

## Comparer (CI de PR — automatique)

Le job `kit` de `kit-self-test.yml` exécute :

```bash
pnpm test:ui:visual
```

**Jamais** `--update-snapshots` dans la CI de PR.

## Mettre à jour la baseline (volontaire — workflow manuel uniquement)

1. **Validation visuelle Victor** via `pnpm ui:preview` (obligatoire avant / juste après — ADR-0021).
2. Sur la branche concernée, déclencher le workflow GitHub Actions **« UI visual baselines »** (`workflow_dispatch`) :
   - Actions → UI visual baselines → Run workflow
   - Option `commit` = true (défaut) : génère les PNG dans l’image `mcr.microsoft.com/playwright:v1.56.1-jammy`, les committe et les pousse sur la branche
   - Un artefact `ui-lab-visual-baselines` est aussi publié (secours si `commit=false`)
3. Vérifier que le commit de baselines apparaît sur la branche, puis que la CI de PR (`Compare /ui-lab visual baselines`) est verte.

Ne **pas** régénérer les PNG sur un Mac pour les committer : le rendu diverge (fonts / anti-aliasing).  
`pnpm test:ui:visual:update` reste disponible pour le debug local uniquement — ce n’est **pas** la source de vérité.

## Port / prérequis (debug local)

```bash
export PHARDEV_DB_TEST_PASSWORD=…
pnpm db:test:up
pnpm test:ui:visual          # compare seulement
pnpm db:test:down
```

Serveur de capture : `http://127.0.0.1:4173` (`UI_VISUAL_PORT` pour surcharger).  
La DB jetable doit être **déjà up** : `scripts/ui-visual-webserver.mjs` ne la démarre pas.
