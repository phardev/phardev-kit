"use client";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  DatePickerField,
  DateRangePicker,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  FilterChip,
  Input,
  OneButton,
  PasswordInput,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ProgressBar,
  RadioGroup,
  RadioGroupItem,
  SegmentedControl,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Slider,
  Spinner,
  StatusBanner,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ToastProvider,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  defaultTheme,
  exampleTheme,
  themeToTokenStyle,
  useToast,
  type DateRangeValue,
  type OneButtonState,
} from "@repo/ui";
import { useEffect, useState, type ReactNode } from "react";
import { ReferenceScreens } from "./ui-lab/reference-screens.tsx";

type LabTab = "components" | "screens";

declare global {
  interface Window {
    /** Test hook — set the lab section tab without relying on Radix pointer events. */
    __uiLabSetTab?: (tab: LabTab) => void;
  }
}

/** Witness strip — getComputedStyle checks against theme tokens. */
function ThemeWitnesses({ themeName }: { themeName: string }) {
  return (
    <div
      className="flex flex-wrap items-center gap-6 rounded-2xl bg-background p-6 shadow-sm"
      data-testid={`ui-lab-theme-${themeName}`}
      data-theme={themeName}
    >
      <Button
        type="button"
        data-testid={`ui-lab-witness-primary-${themeName}`}
        data-witness="primary"
      >
        Primaire
      </Button>
      <span
        className="text-md text-foreground"
        data-testid={`ui-lab-witness-fg-${themeName}`}
        data-witness="fg"
      >
        Texte
      </span>
      <span
        className="rounded-xl border border-border bg-background-subtle px-4 py-2.5 text-sm text-foreground-muted"
        data-testid={`ui-lab-witness-muted-${themeName}`}
        data-witness="border"
      >
        Bordure
      </span>
      <Badge variant="primary">Primary subtle</Badge>
      <Badge variant="primary-solid">Primary solid</Badge>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-md font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

const FRUITS = [
  { value: "pomme", label: "Pomme" },
  { value: "poire", label: "Poire" },
  { value: "cerise", label: "Cerise" },
  { value: "fraise", label: "Fraise" },
  { value: "peche", label: "Pêche" },
];

function ToastDemo() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-4">
      <Button
        type="button"
        variant="secondary"
        data-testid="ui-lab-toast-trigger"
        onClick={() =>
          toast({ title: "Enregistré", description: "Modification prise en compte.", variant: "success" })
        }
      >
        Toast succès
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={() =>
          toast({ title: "Échec", description: "Réessayez plus tard.", variant: "destructive" })
        }
      >
        Toast erreur
      </Button>
    </div>
  );
}

/** Showcase for every @repo/ui component. Real Radix overlays for CSP checks (ADR-0029). */
function UiLabSections() {
  const [state, setState] = useState<OneButtonState>("empty");
  const [fruit, setFruit] = useState("");
  const [selectValue, setSelectValue] = useState("b");
  const [date, setDate] = useState("");
  const [range, setRange] = useState<DateRangeValue>({ from: "", to: "" });
  const [chips, setChips] = useState<string[]>(["actifs"]);
  const [checked, setChecked] = useState(true);
  const [notify, setNotify] = useState(false);
  const [plan, setPlan] = useState("pro");
  const [segment, setSegment] = useState("semaine");
  const [qty, setQty] = useState(2);
  const [volume, setVolume] = useState(40);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  function fakeSave() {
    setSaving(true);
    setTimeout(() => setSaving(false), 1500);
  }

  function toggleChip(id: string) {
    setChips((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  return (
    <div className="flex flex-col gap-12">
      <Section title="Boutons">
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="surface">Surface</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" aria-label="Info">
            i
          </Button>
          <Button disabled>Désactivé</Button>
          <Button
            loading={saving}
            onClick={fakeSave}
            data-testid="ui-lab-button-loading"
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button loading variant="secondary" data-testid="ui-lab-button-loading-static">
            Chargement
          </Button>
        </div>
      </Section>

      <Section title="Champs">
        <div className="grid max-w-xl gap-6">
          <Input
            label="Recherche avec icône"
            type="search"
            placeholder="Rechercher un dossier…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            data-testid="ui-lab-search-input"
          />
          <Input
            label="Montant (icône finale)"
            placeholder="0,00"
            mono
            trailingIcon={<span aria-hidden>€</span>}
            data-testid="ui-lab-trailing-input"
          />
          <Input label="Nom" placeholder="Jeanne Martin" />
          <Input label="E-mail" defaultValue="invalide" error="Adresse e-mail invalide" />
          <Input label="Recherche (sm)" size="sm" placeholder="Rechercher…" />
          <PasswordInput label="Mot de passe" hint="12 caractères minimum" />
          <Textarea label="Message" placeholder="Votre message…" />
        </div>
      </Section>

      <Section title="Checkbox / Switch / Radio">
        <div className="flex flex-wrap items-start gap-10">
          <Checkbox
            label="J'accepte les conditions"
            checked={checked}
            onCheckedChange={(v) => setChecked(v === true)}
          />
          <Switch label="Notifications" checked={notify} onCheckedChange={setNotify} />
          <RadioGroup value={plan} onValueChange={setPlan} aria-label="Offre">
            <RadioGroupItem value="free" label="Gratuit" />
            <RadioGroupItem value="pro" label="Pro" />
            <RadioGroupItem value="team" label="Équipe" />
          </RadioGroup>
        </div>
      </Section>

      <Section title="Segmented, stepper, slider">
        <div className="flex flex-wrap items-center gap-8">
          <SegmentedControl
            aria-label="Période"
            data-testid="ui-lab-segmented"
            value={segment}
            onValueChange={setSegment}
            options={[
              { value: "jour", label: "Jour", testId: "ui-lab-segmented-jour" },
              { value: "semaine", label: "Semaine", testId: "ui-lab-segmented-semaine" },
              { value: "mois", label: "Mois", testId: "ui-lab-segmented-mois" },
            ]}
          />
          <Stepper
            aria-label="Quantité"
            data-testid="ui-lab-stepper"
            value={qty}
            onValueChange={setQty}
            min={0}
            max={10}
          />
        </div>
        <div className="flex max-w-md flex-col gap-2">
          <div className="flex items-center justify-between text-sm text-foreground-muted">
            <span>Volume</span>
            <span className="font-mono" data-testid="ui-lab-slider-value">
              {volume}
            </span>
          </div>
          <Slider
            aria-label="Volume"
            data-testid="ui-lab-slider"
            value={volume}
            onValueChange={setVolume}
            min={0}
            max={100}
            step={5}
          />
        </div>
      </Section>

      <Section title="Select">
        <Select value={selectValue} onValueChange={setSelectValue}>
          <SelectTrigger aria-label="Choix" data-testid="ui-lab-select">
            <SelectValue placeholder="Choisir…" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Option A</SelectItem>
            <SelectItem value="b">Option B</SelectItem>
            <SelectItem value="c">Option C</SelectItem>
          </SelectContent>
        </Select>
      </Section>

      <Section title="Combobox">
        <Combobox
          label="Fruit"
          placeholder="Choisir un fruit"
          value={fruit}
          onChange={setFruit}
          options={FRUITS}
          data-testid="ui-lab-combobox"
        />
      </Section>

      <Section title="Menu, popover, dialog">
        <div className="flex flex-wrap items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" data-testid="ui-lab-menu">
                Menu déroulant
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setState("success")}>
                Succès
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setState("error")}>
                Erreur
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" data-testid="ui-lab-popover">
                Infos
              </Button>
            </PopoverTrigger>
            <PopoverContent>
              <p className="text-sm text-foreground-muted">
                Overlay Radix — position via attribut style (ADR-0029).
              </p>
            </PopoverContent>
          </Popover>

          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="secondary" data-testid="ui-lab-dialog-trigger">
                Ouvrir le dialogue
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirmer l&apos;action</DialogTitle>
                <DialogDescription>
                  Cette action est réversible depuis le laboratoire UI.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="ghost" data-testid="ui-lab-dialog-close">
                    Annuler
                  </Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button>Confirmer</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="surface" data-testid="ui-lab-tooltip-trigger">
                Survoler
              </Button>
            </TooltipTrigger>
            <TooltipContent>Info-bulle Radix</TooltipContent>
          </Tooltip>
        </div>
      </Section>

      <Section title="Dates">
        <div className="flex flex-col gap-6">
          <DatePickerField
            label="Date"
            value={date}
            onChange={setDate}
            data-testid="ui-lab-datepicker-trigger"
          />
          <DateRangePicker
            value={range}
            onChange={setRange}
            testId="ui-lab-daterange"
          />
        </div>
      </Section>

      <Section title="Tableau">
        <div className="grid gap-8 xl:grid-cols-2" data-testid="ui-lab-table-densities">
          {(["comfortable", "compact"] as const).map((density) => (
            <div key={density} className="flex flex-col gap-3">
              <p className="text-sm font-medium text-foreground-muted">
                {density === "comfortable" ? "Confortable (défaut)" : "Compact (opt-in)"}
              </p>
              <Table
                aria-label={`Exemple ${density === "comfortable" ? "confortable" : "compact"}`}
                density={density}
                data-testid={`ui-lab-table-${density}`}
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Montant</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>Facture 001</TableCell>
                    <TableCell>
                      <Badge variant="success" dot>Payée</Badge>
                    </TableCell>
                    <TableCell className="font-mono">120,00 €</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Facture 002</TableCell>
                    <TableCell>
                      <Badge variant="warning" dot>En attente</Badge>
                    </TableCell>
                    <TableCell className="font-mono">48,50 €</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Badges, filtres, avatar">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Neutral</Badge>
          <Badge variant="primary">Primary</Badge>
          <Badge variant="primary-solid">Primary solid</Badge>
          <Badge variant="success" dot>Success</Badge>
          <Badge variant="warning" dot>Warning</Badge>
          <Badge variant="destructive" dot>Destructive</Badge>
          <Badge variant="info" dot>Info</Badge>
          <Badge size="sm" variant="info">sm</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {[
            ["actifs", "Actifs"],
            ["archives", "Archivés"],
            ["brouillons", "Brouillons"],
          ].map(([id, label]) => (
            <FilterChip
              key={id}
              active={chips.includes(id ?? "")}
              onClick={() => toggleChip(id ?? "")}
            >
              {label}
            </FilterChip>
          ))}
          <Avatar name="Jeanne Martin" />
          <Avatar name="Paul" size="sm" />
        </div>
      </Section>

      <Section title="Cartes, bannières, progression">
        <Card className="max-w-md" data-testid="ui-lab-card">
          <CardHeader>
            <CardTitle>Carte</CardTitle>
            <CardDescription>Description de la carte.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProgressBar label="Import" value={3} max={5} />
          </CardContent>
        </Card>
        <div className="grid max-w-md gap-3">
          <StatusBanner message="Information neutre" />
          <StatusBanner variant="success" title="Succès" message="Opération terminée." />
          <StatusBanner variant="warning" message="Attention requise." />
          <StatusBanner variant="destructive" message="Une erreur est survenue." />
          <StatusBanner variant="info" message="Pour info." />
        </div>
        <Separator />
      </Section>

      <Section title="EmptyState (one-button)">
        <div className="grid gap-6 md:grid-cols-2">
          <EmptyState
            title="Aucun élément"
            description="Créez votre premier élément pour commencer."
            actionLabel="Créer"
            onAction={() => setState("success")}
          />
          <OneButton
            state={state}
            title="Action unique"
            description="Pattern one-button (4 états)."
            actionLabel="Lancer"
            onAction={() => setState("loading")}
          />
        </div>
      </Section>

      <Section title="Toast">
        <ToastDemo />
      </Section>

      <Section title="Onglets">
        <Tabs defaultValue="un" className="max-w-md">
          <TabsList>
            <TabsTrigger value="un">Un</TabsTrigger>
            <TabsTrigger value="deux">Deux</TabsTrigger>
          </TabsList>
          <TabsContent value="un">
            <p className="text-sm text-foreground">Contenu du premier onglet.</p>
          </TabsContent>
          <TabsContent value="deux">
            <p className="text-sm text-foreground">Contenu du second onglet.</p>
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="Chargement">
        <div className="flex max-w-md items-center gap-6">
          <Spinner />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </Section>

      <p className="text-sm text-foreground-muted" data-testid="ui-lab-token-default">
        Tokens default primary={defaultTheme.color.primary}
      </p>
    </div>
  );
}

export function UiLabClient() {
  const [labTab, setLabTab] = useState<LabTab>("components");

  useEffect(() => {
    window.__uiLabSetTab = setLabTab;
    return () => {
      delete window.__uiLabSetTab;
    };
  }, []);

  return (
    <ToastProvider>
      <div className="flex flex-col gap-8 p-6 md:p-10">
        <Tabs value={labTab} onValueChange={(v) => setLabTab(v as LabTab)}>
          <TabsList aria-label="Sections du laboratoire">
            <TabsTrigger value="components" data-testid="ui-lab-tab-components">
              Composants
            </TabsTrigger>
            <TabsTrigger value="screens" data-testid="ui-lab-tab-screens">
              Écrans de référence
            </TabsTrigger>
          </TabsList>

          <TabsContent value="components" className="mt-8">
            <div className="flex flex-col gap-12" data-testid="ui-lab-components">
              {/* Heading lives on bg-background of the same tokenized container (contrast). */}
              <section className="flex flex-col gap-4 rounded-2xl bg-background p-6 text-foreground">
                <h2 className="text-md font-semibold text-foreground">Thème default</h2>
                <ThemeWitnesses themeName="default" />
              </section>

              <section
                className="flex flex-col gap-4 rounded-2xl bg-background p-6 text-foreground"
                style={themeToTokenStyle(exampleTheme)}
                data-testid="ui-lab-example-scope"
              >
                <h2 className="text-md font-semibold text-foreground">Thème example</h2>
                <ThemeWitnesses themeName="example" />
              </section>

              <UiLabSections />
            </div>
          </TabsContent>

          <TabsContent value="screens" className="mt-8">
            <ReferenceScreens />
          </TabsContent>
        </Tabs>
      </div>
    </ToastProvider>
  );
}
