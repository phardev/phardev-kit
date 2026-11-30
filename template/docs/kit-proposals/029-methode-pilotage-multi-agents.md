# Kit-proposal 029 — Méthode de pilotage multi-agents dans le kit

- **Date** : 2026-11-30
- **Projet source** : (récolte kit — méthode locale multi-fenêtres)
- **Statut** : proposée
- **Issue phardev-kit** : https://github.com/phardev/phardev-kit/issues/111

## Contexte

Le kit impose déjà `1 issue = 1 worktree = 1 PR`, `feature/<n>-<slug>`, Go Victor,
`pr-review`, `revue-ok` et le guide de test manuel — mais il manque une **méthode
opérationnelle** pour piloter plusieurs agents en parallèle : chemin worktree
fixe, nettoyage post-merge, section issue « Consignes agent », runbook
revue → corrections → delta → merge, et le rôle de la conversation
**architecte** qui dispatch les fenêtres.

Sans ça, chaque projet réinvente des conventions orales et les fenêtres se
mélangent.

## Proposition

Taille **M** (docs + AGENTS + skills + formulaire d’issue ; pas de runtime).

### Livrables

1. **`docs/methode/pilotage-multi-agents.md`** (embarqué projet généré) :
   - fenêtre = issue = worktree `~/Desktop/<repo>-<N>` = branche `feature/<N>-<slug>` depuis `dev` ;
   - nettoyage du worktree après merge ;
   - cycle revue → corrections → relecture **delta** → `revue-ok` → merge ;
   - section **« Rôle de l’architecte »** (voir ci-dessous).
2. **`AGENTS-core`** — puces : fenêtre/chemin Desktop ; nettoyage ; pointeur méthode ; un seul `ci:local` lourd à la fois sur petite machine.
3. **`start-issue`** — créer/utiliser `~/Desktop/<repo>-<N>` ; rappel nettoyage (post-merge).
4. **`pr-review`** — section « Après la revue » (qui corrige, quand relancer une passe delta, qui pose `revue-ok`).
5. **`issue-body-sections.md` + `ISSUE_TEMPLATE/task.yml` + check sync** — section **`## Consignes agent`**.

### Section « Rôle de l’architecte » (dans la doc méthode)

Pour la conversation qui **pilote** les fenêtres (pas celle qui code) :

- chaque message commence par un **en-tête visible** indiquant la fenêtre de destination ;
- la **première ligne** d’un prompt de nouvelle fenêtre est son **titre**, suivie de l’instruction de **nommer la conversation** avec ce titre ;
- **préfixes par projet** pour les noms de fenêtres ;
- une fenêtre **REVUE** par PR, avec un **modèle d’une autre famille** que celui qui a codé ;
- après la revue : corrections dans la fenêtre d’**implémentation**, relecture du **delta seulement** dans la fenêtre REVUE, puis `revue-ok`, merge, et message du type « `#PR mergée : nettoie le worktree…` » ;
- **un seul** `ci:local` lourd à la fois sur une petite machine ;
- **maximum 4** fenêtres de code en parallèle.

## Contournement local en attendant

Conventions orales / `AGENTS.local.md` projet jusqu’à la récolte.

## Critère « structurel »

« Je le voudrais dès le jour 1 du prochain projet » — **oui** : tout projet multi-agents a besoin de la même méthode.
