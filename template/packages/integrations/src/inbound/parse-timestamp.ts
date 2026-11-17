/** Coerce provider timestamp (unix sec/ms, ISO, Date) to Date or null. */
export function toProviderDate(
  value: Date | number | string | null | undefined,
): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    return toProviderDate(value > 1e12 ? value : value * 1000);
  }
  const n = Number(value);
  if (Number.isFinite(n)) return toProviderDate(n);
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
