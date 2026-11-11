# ADR-0028 — Skills externes et skills Phardev additionnels

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Les éditeurs publient désormais des skills officiels. Un skill tiers est un risque de chaîne d'approvisionnement (instructions + scripts exécutés).

## Décision

- **Uniquement des éditeurs de confiance** (éditeur officiel de l'outil ou Trail of Bits), copiés dans `.kit/skills/vendor/<éditeur>/` à un commit figé, relus avant ajout, mis à jour lors d'une récolte.
- Sélection : Vercel (`react-best-practices`, `web-design-guidelines`), Anthropic (`frontend-design`, `skill-creator`), Supabase (`postgres-best-practices`), Better Auth (pack officiel), Expo (sélection), AWS Agent Toolkit (sélection), Currents (`playwright-best-practices`), Trail of Bits (sélection sécurité).
- Skills Phardev additionnels : `scope-guard`, `recette`, `client-report`, `rgpd`, `incident`.
- SEO : preset optionnel `site-public` avec un skill SEO Phardev, hors socle.
- Détail et sources : `docs/skills-catalog.md`.

## Conséquences

—

## Alternatives rejetées

- Installer directement avec `npx skills add` sans figer : rejeté (non reproductible, non relu).

## Références

—
