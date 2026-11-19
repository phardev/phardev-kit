import type { DossierRow } from "./fake-data.ts";

export const PAGE_SIZE = 6;

export type SortKey = "reference" | "libelle" | "statut" | "date" | "montant";
export type SortDir = "asc" | "desc";

export const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "reference", label: "Référence" },
  { key: "libelle", label: "Libellé" },
  { key: "statut", label: "Statut" },
  { key: "date", label: "Date" },
  { key: "montant", label: "Montant", align: "right" },
];

export function compare(a: DossierRow, b: DossierRow, key: SortKey): number {
  const x = a[key];
  const y = b[key];
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x).localeCompare(String(y), "fr");
}

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function pageSelectState(
  pageIds: string[],
  selected: string[],
): boolean | "indeterminate" {
  const selectedOnPage = pageIds.filter((id) => selected.includes(id));
  if (pageIds.length > 0 && selectedOnPage.length === pageIds.length) return true;
  if (selectedOnPage.length > 0) return "indeterminate";
  return false;
}