export function ListFilterSummary({
  filteredCount,
  selectedCount,
}: {
  filteredCount: number;
  selectedCount: number;
}) {
  return (
    <div className="flex items-center justify-between text-sm text-foreground-muted">
      <span data-testid="ui-lab-list-count">
        {filteredCount} dossier{filteredCount > 1 ? "s" : ""}
      </span>
      <span aria-live="polite">{selectedCount} sélectionné(s)</span>
    </div>
  );
}