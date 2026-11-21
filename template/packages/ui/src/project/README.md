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

Les thèmes kit (`src/tokens/themes/`) restent le repli. Les démos ui-lab
(`exampleTheme` + `themeToTokenStyle`) sont indépendantes de `activeTheme`.
