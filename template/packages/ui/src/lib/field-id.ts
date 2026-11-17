/**
 * Field id: explicit id, else derived from the label.
 * Spaces are forbidden — an IDREF (`for`, `aria-describedby`) splits on spaces.
 */
export function fieldId(
  id: string | undefined,
  label: string | undefined,
): string | undefined {
  if (id) return id;
  if (!label) return undefined;
  return label.trim().toLowerCase().replace(/\s+/g, "-");
}
