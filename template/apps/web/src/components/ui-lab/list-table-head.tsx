"use client";

import { TableHead, TableHeader, TableRow } from "@repo/ui";
import { ListSortHead } from "./list-sort-head.tsx";
import { ListTableSelectAll } from "./list-table-select-all.tsx";
import { COLUMNS, type SortDir, type SortKey } from "./list-utils.ts";

export function ListTableHead({
  allChecked,
  sort,
  onToggleSort,
  onToggleAll,
}: {
  allChecked: boolean | "indeterminate";
  sort: { key: SortKey; dir: SortDir };
  onToggleSort: (key: SortKey) => void;
  onToggleAll: (checked: boolean) => void;
}) {
  return (
    <TableHeader>
      <TableRow>
        <ListTableSelectAll allChecked={allChecked} onToggleAll={onToggleAll} />
        {COLUMNS.map((col) => (
          <ListSortHead key={col.key} col={col} sort={sort} onToggleSort={onToggleSort} />
        ))}
        <TableHead className="w-28">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}