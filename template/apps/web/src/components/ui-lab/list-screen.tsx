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
  type DateRangeValue,
} from "@repo/ui";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import {
  DOSSIERS,
  STATUS_BADGE,
  STATUS_LABELS,
  formatEuro,
  type DossierRow,
  type DossierStatus,
} from "./fake-data.ts";
import { ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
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
    <div className="flex flex-col gap-3" aria-busy="true" data-testid="ui-lab-list-loading">
      <Skeleton className="h-10 w-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function ListReady() {
  const [chips, setChips] = useState<DossierStatus[]>([]);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRangeValue>({ from: "", to: "" });
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "date", dir: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    const rows = DOSSIERS.filter(
      (row) =>
        (chips.length === 0 || chips.includes(row.statut)) &&
        (!q || normalize(`${row.reference} ${row.libelle}`).includes(q)) &&
        (!range.from || row.date >= range.from) &&
        (!range.to || row.date <= range.to),
    );
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => factor * compare(a, b, sort.key));
  }, [chips, search, range, sort]);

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

  function toggleAll(checked: boolean) {
    setSelected((s) =>
      checked
        ? [...new Set([...s, ...pageIds])]
        : s.filter((id) => !pageIds.includes(id)),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Filtres"
        data-testid="ui-lab-list-filters"
        className="flex flex-wrap items-end gap-3"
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
                    className="inline-flex items-center gap-1 rounded-sm uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    {col.label}
                    <Icon className="size-3.5" aria-hidden />
                  </button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLUMNS.length + 1} className="py-8 text-center text-foreground-muted">
                Aucun dossier ne correspond aux filtres.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} data-testid="ui-lab-list-row">
                <TableCell className="w-10">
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
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <nav
        aria-label="Pagination"
        data-testid="ui-lab-list-pagination"
        className="flex items-center justify-end gap-3"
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

/** Paginated list: filter chips, search, date range, sortable columns, row selection. */
export function ListScreen({ state, onStateChange }: ScreenProps) {
  const title = "Dossiers";
  return (
    <ScreenFrame screen="list" title={title}>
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
      {state === "ready" ? <ListReady /> : null}
    </ScreenFrame>
  );
}
