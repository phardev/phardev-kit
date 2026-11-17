---
name: integration
description: "Ajoute un adaptateur d'intégration externe à partir du modèle packages/integrations/_template (client Zod, fake, contrat, fiche docs). À utiliser pour « nouvel adaptateur », « brancher un SaaS », « fiche integrations ». Ne pas pour le moteur outbox/webhooks (déjà dans @repo/integrations/src). (KIT-0022)"
---

# integration

Ajoute un service sous `packages/integrations/<service>` sans appels réseau en CI. (ADR-0022)

## Étapes

1. Copier `packages/integrations/_template/` → `packages/integrations/<service>/`.
2. Remplacer schémas Zod, client (`withTimeout` obligatoire), fake, exports.
3. Ajouter l'export dans `packages/integrations/package.json` (`"./service": "./service/index.ts"`).
4. Créer `docs/integrations/<service>.md` depuis le modèle de `docs/integrations/README.md`.
5. Mettre à jour l'index du README integrations.
6. `contract.test.mjs` : skip sauf `<SERVICE>_CONTRACT=1` + identifiants.
7. Brancher l'interface métier (`core` / ports auth) — jamais d'appel HTTP depuis un handler `defineAction` sans outbox si l'appel est critique.
8. Lancer `pnpm check-integrations-docs` (ou le script kit équivalent).

## Garde-fous

- Aucun appel réseau réel dans les tests unitaires / CI kit.
- Timeouts réels (`withTimeout`) sur chaque appel externe.
- Secrets : noms SSM / env seulement dans la fiche — jamais de valeurs.

## Références

ADR-0022, `packages/integrations/_template/README.md`, adaptateurs `ses` et `hibp`.
