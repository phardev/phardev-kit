---
name: to-issues
description: "Découpe un plan/PRD/spec en issues GitHub Phardev : appelle to-tickets, puis ajoute niveau de risque (KIT-0019), graphe « bloquée par », et titres de sections lus depuis .kit/rules/issue-body-sections.md (jamais recopiés dans ce skill). Une issue = une PR relisable en < 15 min. Si données touchées et docs/data-model.md vide → stop, data-model d'abord (KIT-0005). À utiliser pour « découpe en issues », « to-issues ». Ne jamais utiliser to-tickets seul. Ne pas pour démarrer une issue (start-issue) ni triage. (KIT-0019)"
---

# to-issues

Entrée unique pour découper. Ne pas appeler `to-tickets` seul (voir AGENTS-core « Skills d'entrée »).

## 0. Préconditions

Si les issues prévues **touchent aux données** et que `docs/data-model.md` n'est **pas rempli** → **stop**, passer d'abord par le skill **`data-model`** (KIT-0005).

## 1. Appeler to-tickets

Appeler le skill Pocock **`to-tickets`** : slices verticales, quiz utilisateur, graphe de blocage.

**Granularité** : une issue = une PR **relisable en moins de 15 minutes**. Sinon → redécouper.

## 2. Enrichir chaque issue (Phardev)

Après accord sur le découpage, publier sur GitHub avec :

### Titres de sections

Lire **au moment de l'exécution** `.kit/rules/issue-body-sections.md` et utiliser **exactement** ces titres en `## ` dans le corps. Ne pas les recopier ici (source unique partagée avec les Issue Forms).

### Niveau de risque

Indiquer le niveau attendu selon les zones touchées (KIT-0019) — rappel :

| Niveau | Exemples |
|---|---|
| 🟢 faible | UI, textes, styles, composants sans logique |
| 🟡 normal | logique `core`, écran avec données |
| 🔴 sensible | auth, permissions, RLS, schéma / migrations, paiements, données sensibles, intégrations |

Le niveau **définitif** en CI se recalcule depuis les fichiers modifiés ; l'issue porte l'estimation pour CODEOWNERS / revue.

### Graphe « bloquée par »

Pour chaque issue : liste des issues qui la bloquent (ou « aucune »). Formuler explicitement **« bloquée par »** (texte lisible même sans lien natif GitHub).

### Labels

`ready-for-agent` sauf instruction contraire ; `area:*` selon le contenu.

## 3. Pas ici

- Démarrer le code d'une issue → `start-issue`
- Triage de labels → `triage`
- KO isolé de recette → mode rapide du skill `recette` (sans `to-tickets`)
