"use client";

import { Table } from "@repo/ui";
import type { DossierRow } from "./fake-data.ts";
import { ListTableBody } from "./list-table-body.tsx";
import { ListTableHead } from "./list-table-head.tsx";
import type { SortDir, SortKey } from "./list-utils.ts";

type ListReadyTableProps = {
  rows: DossierRow[];
  sort: { key: SortKey; dir: SortDir };
  selected: string[];
  allChecked: boolean | "indeterminate";
  onToggleSort: (key: SortKey) => void;
  onToggleAll: (checked: boolean) => void;
  onToggleRow: (id: string, checked: boolean) => void;
  onOpenRow: (row: DossierRow) => void;
};

export function ListReadyTable(props: ListReadyTableProps) {
  const { rows, sort, selected, allChecked, onToggleSort, onToggleAll, onToggleRow, onOpenRow } =
    props;

  return (
    <Table aria-label="Dossiers" data-testid="ui-lab-list-table">
      <ListTableHead allChecked={allChecked} sort={sort} onToggleSort={onToggleSort} onToggleAll={onToggleAll} />
      <ListTableBody rows={rows} selected={selected} onToggleRow={onToggleRow} onOpenRow={onOpenRow} />
    </Table>
  );
}