# ADR-0029 — CSP `style-src-attr` pour Radix / shadcn

- **Statut** : Accepté
- **Date** : 2026-11-12
- **Décideur** : Victor Piamias

## Contexte

La CSP Lot 9 (F-06 / PA-SEC-07) interdit `unsafe-inline` / `unsafe-eval` sur **`script-src`** (nonce + `strict-dynamic`). Les composants Radix utilisés par le registre shadcn (menu déroulant, popover, …) positionnent les portails via des **attributs `style=`** (top/left/transform). Sans exception, ces overlays sont bloqués par le navigateur.

## Décision

- Ajouter **uniquement** `style-src-attr 'unsafe-inline'` à la CSP.
- Conserver `style-src 'self' 'nonce-…'` (pas de `unsafe-inline` global sur les feuilles de style).
- `script-src` reste strict en **production** : aucun `unsafe-inline` / `unsafe-eval`.
- **Écart développement** : `script-src 'unsafe-eval'` **uniquement** sous `next dev` (React Refresh). La décision suit le **mode de build** (`NODE_ENV` inliné par Next à la compilation) — un `next start` n'émet jamais `unsafe-eval`, même si le shell force `NODE_ENV=development`.
- Écart `style-src-attr` : le risque XSS critique porte sur l'exécution de scripts, pas sur des attributs style de positionnement contrôlés par la lib UI.
- Vérification : page `/ui-lab` avec DropdownMenu + Popover réels ; tests CSP unitaires + HTTP (prod sans eval, dev avec eval).

## Conséquences

- Les overlays Radix fonctionnent sous CSP stricte scripts.
- Toute extension (`style-src 'unsafe-inline'`, `script-src` assoupli) est refusée sans nouvel ADR.

## Alternatives rejetées

- Réécrire le positionnement Radix sans `style=` : coût élevé, hors v1.0.
- Désactiver la CSP sur les pages UI : incompatible F-06.

## Références

ADR-0021 ; F-06 / PA-SEC-07 ; Lot 9 Partie B.

## Historique

- **2026-11-12** — Lot 9 Partie B : introduction de l'écart `style-src-attr`.
- **2026-11-16** — `unsafe-eval` autorisé seulement en `next dev` (mode build), jamais après `next build`.
