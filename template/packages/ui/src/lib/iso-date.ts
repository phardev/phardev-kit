export type IsoDateParts = { year: number; month: number; day: number };

/** Parse YYYY-MM-DD into calendar parts (no timezone). */
export function parseIsoDateParts(iso: string): IsoDateParts | null {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return null;
  return { year, month, day };
}

/** YYYY-MM-DD → DD/MM/YYYY (French display). */
export function formatIsoDateFr(iso: string): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return iso;
  const dd = String(parts.day).padStart(2, "0");
  const mm = String(parts.month).padStart(2, "0");
  return `${dd}/${mm}/${parts.year}`;
}
