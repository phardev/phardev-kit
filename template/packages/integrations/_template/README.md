# Modèle d'adaptateur

Copier ce dossier vers `packages/integrations/<service>/`, renommer les symboles, puis :

1. Remplacer `schemas.ts` (Zod pour chaque réponse).
2. Implémenter `client.ts` (timeouts via `withTimeout`, jamais d'appel sans budget).
3. Fournir `fake.ts` pour les tests unitaires.
4. Garder `contract.test.mjs` désactivé sans identifiants (`*_CONTRACT=1`).
5. Créer `docs/integrations/<service>.md` (voir `docs/integrations/README.md`).
6. Exporter depuis `package.json` de `@repo/integrations`.

Skill Phardev : `integration`.
