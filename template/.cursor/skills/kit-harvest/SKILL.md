---
name: kit-harvest
description: "Rituel de récolte kit (vendredi ~30 min) : intégrer les kit-proposals acceptées, semver, CHANGELOG, republier. À utiliser pour « récolte kit », « release kit », « intégrer les proposals ». Ne pas pour créer une proposal (kit-proposal) ni pour un copier update dans un projet client. (KIT-0020)"
---

# kit-harvest

Récolte hebdomadaire du kit. (KIT-0020, CONTEXT : **Récolte kit**)

## Entrées

- Fiches `docs/kit-proposals/` acceptées (ou issues `phardev-kit` liées)
- `CHANGELOG.md` et version courante

## Déroulé

1. Lister les proposals à intégrer ; confirmer avec Victor si ambigu.
2. Appliquer les changements structurels dans le template / scripts du kit.
3. Rebuild du lock (`node scripts/build-kit-lock.mjs`) si des fichiers verrouillés changent.
4. Bump **semver** + entrée **CHANGELOG**.
5. PR vers `dev` du kit ; ne jamais merger soi-même. (KIT-0019)

## Hors périmètre

- Créer une proposal → `kit-proposal`
- `copier update` dans un projet client → Renovate / process projet, pas ce skill
