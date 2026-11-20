"use client";

import { TableHead } from "@repo/ui";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { COLUMNS, type SortDir, type SortKey } from "./list-utils.ts";

export function ListSortHead({
  col,
  sort,
  onToggleSort,
}: {
  col: (typeof COLUMNS)[number];
  sort: { key: SortKey; dir: SortDir };
  onToggleSort: (key: SortKey) => void;
}) {
  const active = sort.key === col.key;
  const Icon = active ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <TableHead
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={col.align === "right" ? "text-right" : undefined}
    >
      <button
        type="button"
        onClick={() => onToggleSort(col.key)}
        data-testid={`ui-lab-list-sort-${col.key}`}
        className="inline-flex items-center gap-1 rounded-full px-1 uppercase hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        {col.label}
        <Icon className="size-3.5" aria-hidden />
      </button>
    </TableHead>
  );
}