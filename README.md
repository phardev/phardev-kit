# Pack de démarrage — phardev-kit

Résultat de la séance de décisions du 11/11/2026 (grill de 17 questions).

## Contenu

```
CONTEXT.md                          vocabulaire du kit
docs/
├── prd/PRD-phardev-kit-v1.md       le PRD, découpé en 12 lots prêts pour to-issues
├── adr/0001 … 0028                 toutes les décisions, avec les findings d'audit qu'elles traitent
├── skills-catalog.md               skills Pocock, externes (sources) et Phardev à écrire
└── prompts/session-01-lot-0.md     premier prompt Cursor
```

## Comment démarrer

1. Créer le repo privé `phardev/phardev-kit` (organisation sur GitHub Team), branches `main` et `dev`.
2. Déposer ce pack à la racine et le committer sur `dev`.
3. Optionnel mais conseillé : lancer `grill-with-docs` dans Cursor sur le PRD, comme première relecture indépendante.
4. Lancer `to-issues` sur le PRD (§6) pour créer les issues des 12 lots.
5. Ouvrir un agent Cursor avec `docs/prompts/session-01-lot-0.md`.
