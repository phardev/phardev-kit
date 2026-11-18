# Direction visuelle kit v1 — validée par Victor (avec amendements)

**Statut** : **validée par Victor avec amendements** — étape 2 du Lot 9 UI implémentée (tokens Phardev oklch + jeu complet de composants)  
**Date** : 2026-11-16  

**Amendements validés** :

- Thème par défaut = tokens **Phardev oklch** (fondation + `theme-phardev` du monorepo) ; thème `example` = un seul fichier qui ne surcharge que `primary*` (pas un thème sombre)
- **DatePicker + plage de dates en v1.0** (et non v1.1)
- **Animations CSS uniquement** (transitions Tailwind) — pas de framer-motion
- **Geist** auto-hébergé via `next/font` (package `geist`, CSP `font-src 'self'`)
- **One-button = `EmptyState`** (titre, description, une seule action) ; `OneButton` en enveloppe fine
- Menu déroulant : déclencheur **largeur du contenu** (jamais full-width par défaut) ; titres de portée thème sur `bg-background` du même conteneur tokenisé (contraste)
- **Réutiliser l’axe Lot 5** (`@axe-core/playwright` + tags WCAG AA) pour `/ui-lab` — pas de second harnais ; tests clavier Combobox / DropdownMenu / Dialog / DatePicker

Historique : proposition initiale ci-dessous (STOP avant implémentation, 2026-11-16).

**Références** (lecture seule, aucun code métier copié) :

| Source | Choix | Pourquoi |
|---|---|---|
| Monorepo `packages/ui` + `/design-system` (apps/phardev) | **Référence principale** tokens + composants | Page design tokens + atoms/molecules livrés W0–W8 |
| Worktree `phardev-comptoir-avene` | **Référence densité / one-button** | Seule arborescence Comptoir aboutie (~98 `.tsx`) ; `apps/comptoir` dans le monorepo principal = vide |
| Monorepo `apps/comptoir` | Non retenu | 0 fichier UI |

Skills vendor appliqués pour cette direction : `frontend-design` (Anthropic @ `1780c5e5…`) · `web-design-guidelines` (Vercel @ `1a2c79d4…`).

---

## 1. Inventaire composants monorepo (`packages/ui`)

Chemins sous `~/Desktop/Dev/ia/phardev-monorepo/packages/ui/src/…`.  
Libellés métier produit (Comptoir, Deltaxx, …) **hors** périmètre kit — on ne reprend que le rôle UI.

### Atoms (génériques → à porter)

| Composant | Chemin | Rôle | Variantes / tailles |
|---|---|---|---|
| Button | `components/atoms/button.tsx` | CTA | `primary` · `secondary` · `surface` · `ghost` · `destructive` ; sizes `sm` · `md` · `lg` · `touch` · `icon` ; hover scale spring ; focus ring primary |
| Input | `components/atoms/input.tsx` | Champ texte | `default` · `error` ; sizes `sm` (h-10) · `md` (h-12 touch-first) ; label optionnel ; mono |
| Textarea | `components/atoms/textarea.tsx` | Multi-lignes | miroir Input (label / error) |
| Checkbox | `components/atoms/checkbox.tsx` | Booléen | controlled ; label ; disabled ; check Lucide |
| Badge | `components/atoms/badge.tsx` | Statut | `neutral` · `primary` · `primary-solid` · `success` · `warning` · `destructive` · `info` ; sm/md ; dot |
| Card | `components/atoms/card.tsx` | Surface | default / dashed / subtle / table / modal / interactive / kpi |
| Skeleton | `components/atoms/skeleton.tsx` | Chargement | pulse block |
| Spinner | `components/atoms/spinner.tsx` | Chargement | sm/md/lg |
| EmptyState | `components/atoms/empty-state.tsx` | **Pattern one-button** | icon · title · description · **une** action (`actionLabel` / `onAction`) |
| FormFieldError | `components/atoms/form-field-error.tsx` | Erreur champ | message sous champ |
| MenuTrigger | `components/atoms/menu-trigger.tsx` | Déclencheur menu | `secondary` · `primary` ; **pas full-width par défaut** (`min-w` / `max-w`) |
| MenuItem | `components/atoms/menu-item.tsx` | Item menu | — |
| OperatorAvatar | `components/atoms/operator-avatar.tsx` | Avatar | sm/md/lg (→ Avatar kit générique) |
| ProgressBar | `components/atoms/progress-bar.tsx` | Progression | value/max |
| StatusBanner | `components/atoms/status-banner.tsx` | Feedback inline | sémantique |
| PasswordInput | `components/atoms/password-input.tsx` | Mot de passe | visibility toggle |

### Molecules (génériques prioritaires)

| Composant | Chemin | Rôle |
|---|---|---|
| DropdownMenu | `molecules/dropdown-menu.tsx` | Menu ancré |
| Combobox | `molecules/combobox/*` | Select searchable + create |
| PopoverPanel | `molecules/popover-panel.tsx` | Panneau positionné |
| ConfirmModal / Modal | `molecules/confirm-modal.tsx` + surface overlay | Dialog |
| Toast | `molecules/toast/*` | Notifications |
| Table (+ pagination, sort) | `molecules/table/*` | Listes densés |
| FilterChip / FilterChipGroup | atoms + molecules | Filtres |
| Imports* | `molecules/imports/*` | Upload / mapping / **erreurs ligne** |
| AppShell | `molecules/shell/*` | Rail + bottom bar |
| DatePicker* | `molecules/date-picker/*` | Dates (v1.1 si hors scope immédiat) |

### Absents du monorepo (à créer dans le kit, Radix + tokens)

Radio · Switch · Select simple (non-combobox) · Tooltip · Tabs · Separator · Label standalone · Form composé (erreurs) — absents comme primitives nommées ; patterns proches via Checkbox / Menu / overlays.

### Page design tokens

- Route : `apps/phardev/src/app/design-system/page.tsx` (dev-only, `notFound` en prod).
- Colonnes thèmes : CRM · **Phardev** · Perimeo · Deltaxx · PediaListe.
- Swatches : `token-color-swatches.tsx` · `token-structural-swatches.tsx`.
- Tokens source : `packages/ui/tokens/foundation.css` + `theme-phardev.css`.

Référence HTML kit (mêmes valeurs foundation) :  
`docs/design/references/tokens/01-foundation-swatches.html`

---

## 2. Comptoir — densité & one-button

**Version retenue** : `~/Desktop/Dev/ia/.worktrees/phardev-comptoir-avene/` (HEAD `5a0b0c40`).

### Captures (audit, chrome UI)

| Fichier | Écran | Ce qu’on en tire (générique) |
|---|---|---|
| `references/comptoir/01-empty-home-1280.png` | Accueil vide / dépôt | Deux cartes airy ; **une** CTA primaire claire ; rail étroit ; fond atmosphere grid |
| `references/comptoir/02-dense-review-1280.png` | Relecture | Densité élevée : split panes, actions row, peu de chrome |
| `references/comptoir/03-list-filters-1280.png` | Liste + filtres | Filter bar + rows ; empty/list states |
| `references/comptoir/04-dates-table-1280.png` | Table dates | Table dense + shell |

### Pattern one-button (tel qu’appliqué)

1. **EmptyState ui** : titre + description + **au plus une** `Button` primaire (`actionLabel`).
2. **SuiviEmpty Comptoir** : même structure (icône · titre · corps · CTA unique `size="lg"`).
3. Pas de grappe de boutons concurrents dans l’état vide ; secondaire seulement si action de « voir tous » (ghost/secondary), jamais deux primaires.

### Densité

- Shell : `AppShell` rail icônes + contenu `gap-4` / `py-6`.
- Listes : rows `py-3` · `gap-x-4` ; filter bar `p-4` + chips.
- Touch-first sur formulaires (`h-12` md) ; listes plus compactes (`sm` / `h-10` triggers).

> Note : les captures Comptoir montrent l’accent **produit** (violet Deltaxx). Le **thème défaut kit** = palette **Phardev** (vert `#386641`), pas l’accent Comptoir.

---

## 3. Direction esthétique (frontend-design)

- **Sujet** : socle d’apps métier officine / back-office — crédible, dense, lisible 8 h/jour.
- **Ton** : utilitaire raffiné (pas landing maximaliste) ; identité via **vert Phardev + or accent discret**, pas teal générique ni dark/orange.
- **Différenciation** : oklch, Geist, rayons 6–16, ombres soft, motion 150–200 ms ; empty states « une action ».
- **À éviter** (skill) : Inter/Roboto par défaut, dégradés violet, cards partout, pills excessives, glow.

---

## 4. Proposition de tokens (thème `default` kit)

Remplace l’actuel `#0f766e` / thème example sombre-orange.

### Couleur (oklch — aligné `foundation.css` + `theme-phardev.css`)

| Token | Valeur | Note |
|---|---|---|
| `primary` | `oklch(0.467 0.078 149)` ≈ `#386641` | Brand deep |
| `primaryHover` | `oklch(0.395 0.072 149)` | Press/hover (plus foncé) |
| `primarySubtle` | `oklch(0.865 0.066 147)` ≈ `#b7dfba` | Mint |
| `primaryFg` | `oklch(0.99 0 0)` | Sur primary — **jamais** `text-white` hardcodé |
| `brandAccent` | `oklch(0.802 0.113 84)` ≈ `#e1b864` | Or — badge / accent rare |
| `background` | `oklch(0.99 0 0)` | Page |
| `backgroundSubtle` / `surface` | `oklch(0.974 0.008 240)` | Zones |
| `border` | `oklch(0.88 0.012 240)` | |
| `foreground` | `oklch(0.13 0 0)` | |
| `foregroundMuted` | `oklch(0.44 0 0)` | |
| `success` / `warning` / `destructive` / `info` | foundation | + `*-muted` |

Thème `example` (kit) : **un seul fichier** qui ne change que `primary*` (+ éventuellement accent) — **pas** un thème sombre complet ; doit garder contraste titre/fond (voir §6).

### Typographie

- `font-sans` : **Geist Sans** (comme monorepo) — fallback `ui-sans-serif, system-ui`.
- `font-mono` : **Geist Mono**.
- Échelle : sm 0.875 / md 0.875–1 (UI) / lg titres ; labels medium ; titres semibold tracking-tight.
- Eyebrow optionnel : `11px` uppercase tracking `0.12em` (classe monorepo `.ui-eyebrow`) — usage parcimonieux.

### Espacements

Échelle 4 px : 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 (tokens `--spacing-*`).

### Rayons

`sm 6` · `md 8` · `lg 12` · `xl 16` · `full`.

### Ombres

`sm` / `md` / `lg` / `xl` (valeurs foundation).

### États interactifs

| État | Comportement |
|---|---|
| hover | primary → `primaryHover` + ombre légère ; secondary bordure primary/25 ; ghost fond `primarySubtle/50` |
| focus-visible | ring 2 · `primary/50` · offset 2 |
| active / press | scale ~0.985 (motion reduce off) |
| disabled | opacity 50 · pointer-events none |

### Transitions

`--motion-fast: 150ms` · `--motion-normal: 200ms` · ease `cubic-bezier(0.4, 0, 0.2, 1)` ; respect `prefers-reduced-motion`.

### Densité

- Formulaires : Input/Button `md` = h-12.
- Triggers menu / chips liste : h-10, **largeur intrinsèque** (pas `w-full` sauf `fullWidth` explicite).
- Empty : py-16 · une CTA.

---

## 5. Mapping composants étape 2 (après validation)

Porter depuis monorepo (adapté tokens kit, sans framer obligatoire en v1 si trop lourd — CSS transitions OK) :

Button · Input · Textarea · Combobox · Checkbox · Label · Form+errors · Dialog · DropdownMenu · Popover · Table · Badge · Toast · Skeleton · Card · Avatar · EmptyState(one-button) · Separator\* · Tooltip\* · Tabs\* · Radio\* · Switch\* · Select\*  

\* = créer (Radix) si absent.

Corrections UI lab déjà identifiées (à faire en étape 2) :

1. Titre de scope thématique : fond + `text-foreground` dans le **même** conteneur tokenisé (ou contraste ≥ 4.5:1).
2. Trigger DropdownMenu : `inline-flex` + largeur contenu (pattern `MenuTrigger`, pas stretch).

---

## 6. Pourquoi le « test axe » n’a pas vu le contraste

**Il n’y a pas de test axe-core aujourd’hui.**  
Le test Playwright actuel compare seulement `getComputedStyle` de **témoins** (bouton / texte / panneau avec `bg-bg`) aux tokens. Le titre « Thème example » était **hors** panneau `bg-bg` : `text-fg` clair du thème example sur fond page clair → contraste cassé, non mesuré.

**Correctif tests (étape 2)** :

1. Ajouter **axe-core** (ou assert contraste WCAG) sur `/ui-lab` : chaque texte visible vs arrière-plan effectif.
2. Étendre les témoins : heading de chaque scope thème doit vivre sur `bg-background` du scope.
3. Échec si ratio &lt; 4.5:1 (texte normal) / 3:1 (large).

---

## 7. Décision demandée à Victor

Valider ou amender avant code :

- [ ] Thème défaut = palette **Phardev** oklch (ci-dessus), abandon teal `#0f766e` + example sombre/orange  
- [ ] Typo Geist  
- [ ] One-button = EmptyState monorepo / SuiviEmpty  
- [ ] Densité = shell + listes Comptoir (captures)  
- [ ] Liste composants §5 (+ créations Radix pour manquants)  
- [ ] Correctifs contraste + largeur menu + test axe en étape 2  

**STOP** — aucune implémentation UI tant que cette direction n’est pas validée.

---

## 8. v1.1 « tactile et aéré »

> **Captures étape 4** : **63 PNG** générés en CI Linux (`tests/ui-visual/__screenshots__/`, `workflow_dispatch` — jamais sur Mac). Comparaison **active** sur les PR (`pnpm test:ui:visual`) ; une capture manquante = échec CI (aligné job `visual` Lot 7). **Validation visuelle Victor** : case ouverte ci-dessous — à cocher par Victor uniquement.

**Cette section remplace la densité Comptoir** (§2 : « densité & one-button » et la case « Densité = shell + listes Comptoir » du §7). Le pattern **one-button** (une action principale par écran, 4 états) est conservé ; seule la densité change : on passe d'une interface compacte à une interface **aérée et tactile**.

### Principes

| Sujet | Règle v1.1 |
|---|---|
| Espacement | Aéré partout : écarts de page `gap-6/8` (sections `gap-12`), contenu `p-5` mobile / `p-10` bureau, cartes `p-8`, champs `h-12`, lignes de liste hautes. Fin du `py-2` forcé sur les cellules. |
| Surfaces | Page gris froid (`background`), cartes / tableaux / overlays **blancs** (`surface`), rayons **16–24** (`rounded-2xl` = 24 pour cartes, tableaux, dialogues, écrans de référence). |
| Bordures | Presque aucune bordure dure sur cartes / tableaux / overlays : **ombres douces diffuses** (`--token-shadow-sm/md/lg`, premier calque = anneau 1 px à ~4 % d'opacité). Les champs gardent une bordure atténuée (`border/60`). |
| Contrôles | **Pilule** : `Button` (`rounded-full`, icône ronde 44 px), `FilterChip`, `Tabs`, `Badge`, `Switch` (48×28), `SegmentedControl`, `Stepper`, champ de recherche (`rounded-full` + icône loupe). |
| Rayons concentriques | `rayon intérieur = rayon extérieur − marge` (ex. menu `rounded-xl` 20 + `p-1` → items `rounded-lg` 16 ; carte 24 → éléments 16). |
| Palette | **Inchangée** : `primary`, `primaryHover`, `primarySubtle`, `primaryFg`, `brandAccent` (Phardev oklch). Seuls `background` / `backgroundSubtle` / `surface` changent (gris froid ↔ blanc). |

### Tokens

- Rayons : `sm 10` · `md 14` · `lg 16` · `xl 20` · **`2xl 24`** (nouveau) · `full 9999` (`--token-radius-*`, `--radius-2xl` dans `@theme`).
- Couleurs : `background ≈ oklch(0.962 0.005 250)`, `backgroundSubtle ≈ oklch(0.935 0.009 250)`, `surface = oklch(1 0 0)`.
- Ombres douces : `--token-shadow-sm|md|lg` → utilitaires `shadow-sm|md|lg` (`styles.css`).
- Mouvement : `--token-ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (ease-out marqué), durées 150 / 200 ms (< 300 ms), **press = `scale(var(--token-press-scale))`** (défaut `0.97`, jamais `scale-[0.97]` en dur), CSS uniquement (pas de framer-motion), kill-switch `prefers-reduced-motion` conservé.
- Utilitaire `.ui-page-grid` : grille très légère sur le fond de page (utilisé par `/ui-lab`).

### Composants

- **Button** : pilule, ombre douce, `loading` (Spinner inline décoratif, `aria-busy`, pointeur et clic inertes, reste focusable).
- **Card** : blanche, `rounded-2xl`, ombre douce, bordure transparente.
- **Input** : plus arrondi (`rounded-xl`, pilule pour `type="search"` + loupe automatique), `leadingIcon` / `trailingIcon`, prop `shape`.
- **Table** : `density?: "comfortable" | "compact"` — **`comfortable` par défaut** (lignes hautes, `px-6 py-6`), `compact` en **opt-in** ; `TableHead` / `TableCell` héritent par contexte React ; conteneur `rounded-2xl`, ombre douce, sans bordure dure.
- **Switch** : pilule plus grande, thumb blanc avec ombre.
- **Nouveaux** : `SegmentedControl` (radiogroup, tabindex itinérant, ←/→/↑/↓/Home/End, `testId` par segment), `Stepper` (− / valeur / +, contrôlé, `aria-disabled` aux bornes pour garder le focus), `Slider` (`@radix-ui/react-slider`, piste douce, pouce rond).
- **Adoucis** : Dialog, Popover, DropdownMenu, Select, Combobox, DatePicker, Toast, Tabs, FilterChip, StatusBanner, AppShell (ombre douce + rayons plus grands, bordures atténuées).

### `/ui-lab`

Fond de page `ui-page-grid`, écarts `gap-6/8`, tableau confortable **et** compact côte à côte (onglet Composants), démos `SegmentedControl` / `Stepper` / `Slider` / champ de recherche avec icône / `Button loading`, barre d'outils des écrans en `SegmentedControl`, liste confortable par défaut (le compact reste dans le labo composants), tableau de bord aéré.

### Skills appliqués

- `emilkowalski/emil-design-eng` : press `scale(0.97)`, ease-out personnalisé, mouvement < 300 ms, CSS uniquement.
- `jakubkrehel/make-interfaces-feel-better` : rayons concentriques, ombres douces plutôt que bordures dures, alignement optique, transitions CSS interruptibles.

### À valider par Victor

- [ ] Validation visuelle Victor — rendu `/ui-lab` (composants + écrans) : gris froid / blanc, ombres, pilules
- [ ] Densité « aérée » acceptable pour les listes métier (sinon `Table density="compact"` en opt-in)
