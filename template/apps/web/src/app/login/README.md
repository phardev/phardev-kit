# Login web (gabarit kit)

## Qui est branché ?

- **`page.tsx`** — soft-auth (`resolveLoginDestination`) puis rendu du formulaire.
- **`login-form.tsx` / `login-form-submit.ts`** — gabarit UI + submit (AbortSignal).

Un projet qui fournit sa propre vue (`LoginView` ou équivalent) remplace typiquement
`page.tsx` pour importer sa vue et **n’utilise plus** le gabarit form.

## Éviter knip / conflits Copier (#106 / 025)

Copier marque ces fichiers en `_skip_if_exists` :

- `apps/web/src/app/login/page.tsx`
- `apps/web/src/app/login/login-form.tsx`
- `apps/web/src/app/login/login-form-submit.ts`
- `apps/web/src/app/login/login-form-submit.unit.test.ts`

Donc :

1. **Vue projet** — adapter `page.tsx`, puis **supprimer** les `login-form*` non
   importés (knip + budgets). Un `copier update` ne les recrée pas.
2. **Garder le gabarit** — ne rien supprimer ; les updates kit n’écrasent pas non
   plus une copie déjà présente (éditions locales conservées).

`two-factor/` reste mis à jour par Copier (hors `_skip_if_exists`).

Ne pas laisser un `login-form.tsx` mort + exemption knip / filtre budgets projet :
préférer la suppression une fois la vue projet branchée.
