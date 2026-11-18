"use client";

import {
  Badge,
  Button,
  Checkbox,
  DateRangePicker,
  EmptyState,
  FilterChip,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
  useToast,
  type DateRangeValue,
} from "@repo/ui";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";
import {
  DOSSIERS,
  STATUS_BADGE,
  STATUS_LABELS,
  formatEuro,
  type DossierRow,
  type DossierStatus,
} from "./fake-data.ts";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

const PAGE_SIZE = 6;

type SortKey = "reference" | "libelle" | "statut" | "date" | "montant";
type SortDir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "reference", label: "Référence" },
  { key: "libelle", label: "Libellé" },
  { key: "statut", label: "Statut" },
  { key: "date", label: "Date" },
  { key: "montant", label: "Montant", align: "right" },
];

function compare(a: DossierRow, b: DossierRow, key: SortKey): number {
  const x = a[key];
  const y = b[key];
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x).localeCompare(String(y), "fr");
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function ListLoading() {
  return (
    <div className="ui-crossfade flex flex-col gap-4" aria-busy="true" data-testid="ui-lab-list-loading">
      <Skeleton className="h-12 w-full rounded-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function ListReady({ created }: { created: DossierRow[] }) {
  const { toast } = useToast();
  const [chips, setChips] = useState<DossierStatus[]>([]);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRangeValue>({ from: "", to: "" });
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "date", dir: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    const rows = [...created, ...DOSSIERS].filter(
      (row) =>
        (chips.length === 0 || chips.includes(row.statut)) &&
        (!q || normalize(`${row.reference} ${row.libelle}`).includes(q)) &&
        (!range.from || row.date >= range.from) &&
        (!range.to || row.date <= range.to),
    );
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => factor * compare(a, b, sort.key));
  }, [created, chips, search, range, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const pageIds = rows.map((r) => r.id);
  const selectedOnPage = pageIds.filter((id) => selected.includes(id));
  const allChecked: boolean | "indeterminate" =
    pageIds.length > 0 && selectedOnPage.length === pageIds.length
      ? true
      : selectedOnPage.length > 0
        ? "indeterminate"
        : false;

  function toggleChip(status: DossierStatus) {
    setChips((c) => (c.includes(status) ? c.filter((s) => s !== status) : [...c, status]));
    setPage(1);
  }

  function toggleSort(key: SortKey) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
  }

  function openRow(row: DossierRow) {
    toast({ title: "Ouverture…", description: row.reference, variant: "success" });
  }

  function onRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, row: DossierRow) {
    // Only when the row itself has focus (inner checkbox / button keep their own Enter).
    if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      openRow(row);
    }
  }

  function toggleAll(checked: boolean) {
    setSelected((s) =>
      checked
        ? [...new Set([...s, ...pageIds])]
        : s.filter((id) => !pageIds.includes(id)),
    );
  }

  return (
    <div className="ui-crossfade flex flex-col gap-6">
      <div
        role="group"
        aria-label="Filtres"
        data-testid="ui-lab-list-filters"
        className="flex flex-wrap items-end gap-4"
      >
        {(Object.keys(STATUS_LABELS) as DossierStatus[]).map((status) => (
          <FilterChip
            key={status}
            active={chips.includes(status)}
            onClick={() => toggleChip(status)}
            data-testid={`ui-lab-list-chip-${status}`}
          >
            {STATUS_LABELS[status]}
          </FilterChip>
        ))}
        {/* type="search" → pill field + leading search icon (airy default). */}
        <Input
          label="Recherche"
          size="sm"
          type="search"
          placeholder="Référence ou libellé"
          value={search}
          data-testid="ui-lab-list-search"
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <DateRangePicker
          value={range}
          onChange={(next) => {
            setRange(next);
            setPage(1);
          }}
          testId="ui-lab-list-range"
        />
      </div>

      <div className="flex items-center justify-between text-sm text-foreground-muted">
        <span data-testid="ui-lab-list-count">
          {filtered.length} dossier{filtered.length > 1 ? "s" : ""}
        </span>
        <span aria-live="polite">{selected.length} sélectionné(s)</span>
      </div>

      <Table aria-label="Dossiers" data-testid="ui-lab-list-table">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Sélectionner la page"
                checked={allChecked}
                onCheckedChange={(v) => toggleAll(v === true)}
                data-testid="ui-lab-list-select-all"
              />
            </TableHead>
            {COLUMNS.map((col) => {
              const active = sort.key === col.key;
              const Icon = active ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
              return (
                <TableHead
                  key={col.key}
                  aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  className={col.align === "right" ? "text-right" : undefined}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    data-testid={`ui-lab-list-sort-${col.key}`}
                    className="inline-flex items-center gap-1 rounded-full px-1 uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    {col.label}
                    <Icon className="size-3.5" aria-hidden />
                  </button>
                </TableHead>
              );
            })}
            <TableHead className="w-28">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="ui-stagger-children">
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLUMNS.length + 2} className="py-16 text-center text-foreground-muted">
                Aucun dossier ne correspond aux filtres.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.id}
                data-testid="ui-lab-list-row"
                tabIndex={0}
                aria-label={`Dossier ${row.reference}`}
                onClick={() => openRow(row)}
                onKeyDown={(event) => onRowKeyDown(event, row)}
                className="group/row cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
              >
                <TableCell className="w-10" onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    aria-label={`Sélectionner ${row.reference}`}
                    checked={selected.includes(row.id)}
                    onCheckedChange={(v) =>
                      setSelected((s) =>
                        v === true ? [...s, row.id] : s.filter((id) => id !== row.id),
                      )
                    }
                  />
                </TableCell>
                <TableCell className="font-mono">{row.reference}</TableCell>
                <TableCell>{row.libelle}</TableCell>
                <TableCell>
                  <Badge variant={STATUS_BADGE[row.statut]} dot>
                    {STATUS_LABELS[row.statut]}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono">{row.date}</TableCell>
                <TableCell className="text-right font-mono">{formatEuro(row.montant)}</TableCell>
                <TableCell className="py-3 text-right" onClick={(event) => event.stopPropagation()}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Ouvrir ${row.reference}`}
                    data-testid="ui-lab-list-row-open"
                    onClick={() => openRow(row)}
                    className={cn(
                      "opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100",
                      "max-md:opacity-100 [@media(hover:none)]:opacity-100",
                    )}
                  >
                    Ouvrir
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <nav
        aria-label="Pagination"
        data-testid="ui-lab-list-pagination"
        className="flex items-center justify-end gap-4"
      >
        <Button
          type="button"
          variant="surface"
          size="sm"
          disabled={current <= 1}
          onClick={() => setPage(current - 1)}
          data-testid="ui-lab-list-prev"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Précédent
        </Button>
        <span className="text-sm text-foreground-muted" data-testid="ui-lab-list-page">
          Page {current} / {pageCount}
        </span>
        <Button
          type="button"
          variant="surface"
          size="sm"
          disabled={current >= pageCount}
          onClick={() => setPage(current + 1)}
          data-testid="ui-lab-list-next"
        >
          Suivant
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </nav>
    </div>
  );
}

/** Paginated list (airy, comfortable rows — compact density lives in the components lab): filter chips, search, date range, sortable columns, row selection. */
export function ListScreen({ state, onStateChange }: ScreenProps) {
  const { toast } = useToast();
  const title = "Dossiers";
  const [created, setCreated] = useState<DossierRow[]>([]);

  /** Optimistic: the new row shows up and the toast fires before any (fake) round-trip. */
  function createDossier() {
    const n = created.length + 1;
    setCreated((list) => [
      {
        id: `new-${n}`,
        reference: `DOS-${String(2000 + n)}`,
        libelle: "Nouveau dossier",
        statut: "ouvert",
        responsable: "Jeanne Martin",
        date: "2026-12-31",
        montant: 0,
      },
      ...list,
    ]);
    toast({ title: "Dossier créé", variant: "success" });
  }

  return (
    <ScreenFrame
      screen="list"
      title={title}
      primaryAction={
        state === "ready" ? (
          <PrimaryAction
            label="Nouveau dossier"
            tooltip="Créer un dossier (⌘K : toutes les actions)"
            data-testid="ui-lab-list-primary"
            onClick={createDossier}
          />
        ) : null
      }
    >
      <ScreenTitle title={title} description="Liste paginée avec filtres, tri et sélection." />
      {state === "loading" ? <ListLoading /> : null}
      {state === "empty" ? (
        <EmptyState
          title="Aucun dossier"
          description="Créez votre premier dossier pour alimenter la liste."
          actionLabel="Créer un dossier"
          onAction={() => onStateChange?.("ready")}
        />
      ) : null}
      {state === "error" ? (
        <ScreenError
          message="Le chargement des dossiers a échoué."
          onRetry={() => onStateChange?.("ready")}
        />
      ) : null}
      {state === "ready" ? <ListReady created={created} /> : null}
    </ScreenFrame>
  );
}
