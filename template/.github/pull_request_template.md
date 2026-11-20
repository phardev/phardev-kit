## Explication

<!-- Langage simple, sans jargon.
- Quoi
- Comment
- Pourquoi
- Ce que ça change pour l'utilisateur ou la sécurité -->

-

## Guide de test manuel

<!-- Pour Victor.
- Comptes à utiliser
- Pages / écrans
- Résultat attendu
- Ce qui doit être refusé
Si rien n'est visible à l'écran : le dire clairement et expliquer ce que les tests automatiques prouvent. -->

-

## Fait

-

## Testé

<!-- Coller ici le rapport Markdown produit par `pnpm ci:local` (SHA = dernier commit).
Victor ne merge que si le rapport est vert. -->

-

## Pas fait

-

## Justification garde-fous

<!-- Obligatoire si le diff introduit @ts-ignore, eslint-disable, .skip/.only, ou baisse un seuil kit.config.ts.
Format : - `chemin:symbole` — raison
Voir docs/ci/guardrails.md. Toute justification → PR au minimum 🟡 (pas d'automerge). -->

## Merge (discipline — plan gratuit)

- [ ] Je ne merge que si le rapport **`pnpm ci:local`** est vert sur le **dernier commit** (`revue-ok` compris pour une PR 🔴 ou UI). Les agents ne mergent jamais.
- [ ] Validé visuellement par Victor (si la PR touche `apps/*/app/**`, `apps/*/components/**` ou `packages/ui/**`).

## Questions

-
