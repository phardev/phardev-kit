# Zone projet UI

Fichiers **hors** `kit.lock` (voir `docs/kit-lock-zones.md`).

## Thème actif (`kitConfig.ui.activeTheme`)

1. Ajouter un thème :

   - `packages/ui/src/project/<id>-theme.ts`, ou
   - `packages/ui/src/project/themes/<id>.ts`

2. Exporter `<id>Theme` (camelCase), ou `theme` / `default`.

3. Dans `kit.config.ts` :

   ```ts
   ui: { activeTheme: "<id>" },
   ```

4. Régénérer : `pnpm --filter @repo/ui generate:tokens`

   Cela écrit `packages/ui/src/project/generated-tokens.css` (zone projet,
   hors `kit.lock` — #88). `styles.css` / `@repo/ui/tokens.css` pointent ici.

Id déclaré mais fichier absent aux trois emplacements → **erreur** à
`generate:tokens` et au démarrage web (`instrumentation`) — jamais de repli
silencieux sur `default`.

Les thèmes kit (`src/tokens/themes/`) sont le repli **uniquement** quand
l’id pointe vers un fichier kit existant. Les démos ui-lab (`exampleTheme` +
`themeToTokenStyle`) sont indépendantes de `activeTheme`.
