# Garde-fous affaiblis — justification en PR

La CI (`guardrails`) échoue si le diff introduit :

- `@ts-ignore` / `@ts-expect-error`
- `eslint-disable` (toute forme)
- `.skip(` / `.only(`
- baisse visible d’un seuil `kit.config.ts` (`maxFileLines`, `maxFunctionLines`, `maxCognitiveComplexity`, `maxQueriesPerAction`, `defaultTimeoutMs`, `p95Margin`)

## Format obligatoire dans le corps de PR

```markdown
## Justification garde-fous
- `chemin/fichier.ts:@ts-ignore` — raison factuelle en une ligne
- `kit.config.ts:maxFileLines` — raison
```

Chaque occurrence doit avoir une entrée. Une justification rend la PR **au minimum 🟡** (pas d’automerge) et est reprise dans le commentaire de risque.

Voir AGENTS-core § garde-fous (KIT-0020 / KIT-0027).
