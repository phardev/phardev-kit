# ADR-0026 — Mobile : preset Expo encadré

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le projet client B (mobile + API) est la première app mobile de Victor ; la publication Apple est le point piégeux.

## Décision

- Expo managé + EAS Build / Submit / Update. Aucun module natif sur mesure en v1 (ADR si besoin).
- Coûts au nom du client : EAS Starter (19 $/mois), comptes Apple Developer et Google Play.
- Sécurité : tokens uniquement dans `expo-secure-store` ; zéro secret dans le bundle (scan CI) ; aucune règle métier dans l'app ; deep links validés côté serveur ; déconnexion à distance ; aucune donnée `sensible` en cache local.
- Checklist « revue Apple » : suppression de compte dans l'app, politique de confidentialité, compte de démo, justification des permissions, pas de mention d'Android sur iOS.
- Canaux EAS Update stricts (`preview` / `production`) ; une OTA ne change jamais le natif ; vérification de la runtime version.
- Fiche de procédure pour reprendre un bundle ID iOS / une fiche Google Play existants.
- Tests : logique dans `core` / `apps/api` ; Maestro pour 5–10 parcours ; Sentry React Native ; build de test hebdomadaire.
- Skill `mobile-guide`, alimenté pendant le premier projet mobile.

## Conséquences

—

## Alternatives rejetées

- Detox : écarté au profit de Maestro (plus simple à faire maintenir par un agent).

## Références

—

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
