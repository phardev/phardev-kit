"use client";

import { Checkbox, TableHead } from "@repo/ui";

export function ListTableSelectAll({
  allChecked,
  onToggleAll,
}: {
  allChecked: boolean | "indeterminate";
  onToggleAll: (checked: boolean) => void;
}) {
  return (
    <TableHead className="w-10">
      <Checkbox
        aria-label="Sélectionner la page"
        checked={allChecked}
        onCheckedChange={(v) => onToggleAll(v === true)}
        data-testid="ui-lab-list-select-all"
      />
    </TableHead>
  );
}