# ADR-0021 — Design system et registre UI

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Style « one-button » réutilisé, mais chaque client a sa charte. Audit : tests sur 375 / 768 / 1440 px, défauts responsive.

## Décision

- **Design tokens sémantiques** en source unique → variables CSS Tailwind (web) + config NativeWind (mobile). Un thème par client.
- **Deux registres au format shadcn** : web (shadcn/ui + composants maison) et mobile (react-native-reusables + composants maison). Les composants sont **copiés** dans le projet ; les améliorations remontent par `kit-proposal`.
- **Patterns d'écrans** documentés : one-button, liste paginée + filtres, import avec aperçu et erreurs ligne par ligne, tableau de pilotage, formulaire Zod partagé client / serveur. **4 états obligatoires** : chargement, vide, erreur, succès.
- Vérifications : axe (WCAG AA) dans les e2e smoke, captures sur 375 / 768 / 1440 px avec comparaison visuelle sur PR 🟡 / 🔴, lint interdisant les valeurs en dur hors tokens.
- v1.0 : tokens + composants shadcn de base + pattern one-button. Registre complet pendant le projet client B (mobile + API) (v1.1).

## Conséquences

—

## Alternatives rejetées

- Librairie de composants importée : rejetée (blocage au premier besoin spécifique).

## Références

§3.6 Responsive / UX mobile (audit externe A).

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
