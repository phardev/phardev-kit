# Modèle d'adaptateur

Copier ce dossier vers `packages/integrations/<service>/`, renommer les symboles, puis :

1. Remplacer `schemas.ts` (Zod pour chaque réponse).
2. Implémenter `client.ts` (timeouts via `withTimeout`, jamais d'appel sans budget).
3. Exposer une clé d'idempotence obligatoire (`idempotencyKey` = id outbox) et la transmettre au fournisseur quand il la supporte (`Idempotency-Key` ici).
4. Fournir `fake.ts` pour les tests unitaires.
5. Garder `contract.test.mjs` désactivé sans identifiants (`*_CONTRACT=1`).
6. Créer `docs/integrations/<service>.md` (voir `docs/integrations/README.md`).
7. Exporter depuis `package.json` de `@repo/integrations`.

Handler outbox (exemple) :

```ts
handlers: {
  probe: async ({ payload, signal, idempotencyKey }) => {
    await client.ping({ idempotencyKey });
  },
}
```

Skill Phardev : `integration`.

