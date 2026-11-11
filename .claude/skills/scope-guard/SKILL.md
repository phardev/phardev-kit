---
name: scope-guard
description: "Compare une demande nouvelle au périmètre figé (référence d'intake, PRD, hors périmètre des issues). À utiliser pour « hors périmètre », « avenant », « juste ça en plus », ou avant d'accepter un critère hors référence. Signale seulement — ne refuse jamais. Ne pas utiliser pour trier des labels GitHub (triage) ni pour découper un PRD (to-issues). (KIT-0024)"
---

# scope-guard

Garde-fou de périmètre contractuel. Signale ; **ne refuse jamais**. La décision revient à Victor.

## Quand

Toute demande nouvelle mid-projet : feature, écran, intégration, critère, « juste un petit ajout ».

## Méthode

1. Lire le périmètre figé : `docs/reference/` (si présent), PRD, sections **Hors périmètre** des issues concernées.
2. Classer la demande :
   - **dans le périmètre**
   - **hors périmètre**
   - **ambigu**
3. Citer la **référence** (fichier + section).
4. Si hors périmètre ou ambigu : proposer une **ligne d'avenant** (formulation courte pour le client).

## Sortie (obligatoire)

```markdown
## Classement
dans le périmètre | hors périmètre | ambigu

## Référence
`<chemin>` — `<section>`

## Proposition d'avenant
<une ligne, ou « — » si dans le périmètre>
```

Ne pas bloquer le travail : signaler, puis attendre la décision de Victor. (KIT-0024)
