import { parseIsoDateParts } from "./iso-date.ts";

/** Monday-first French weekday labels. */
export const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** Number of empty cells before the 1st (Monday = 0). */
export function startOffset(year: number, month: number): number {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1;
}

/** Calendar view (year, 0-based month) for an ISO value, defaulting to today. */
export function viewFromIso(value?: string): { year: number; month: number } {
  const parts = value ? parseIsoDateParts(value) : null;
  const now = new Date();
  return {
    year: parts?.year ?? now.getFullYear(),
    month: (parts?.month ?? now.getMonth() + 1) - 1,
  };
}

/** month is 0-based; returns YYYY-MM-DD. */
export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
