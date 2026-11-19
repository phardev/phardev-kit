"use client";

import { FilterChip } from "@repo/ui";
import { STATUS_LABELS, type DossierStatus } from "./fake-data.ts";

export function ListFilterChips({
  chips,
  onToggleChip,
}: {
  chips: DossierStatus[];
  onToggleChip: (status: DossierStatus) => void;
}) {
  return (
    <>
      {(Object.keys(STATUS_LABELS) as DossierStatus[]).map((status) => (
        <FilterChip
          key={status}
          active={chips.includes(status)}
          onClick={() => onToggleChip(status)}
          data-testid={`ui-lab-list-chip-${status}`}
        >
          {STATUS_LABELS[status]}
        </FilterChip>
      ))}
    </>
  );
}