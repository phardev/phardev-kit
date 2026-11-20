"use client";

import { DateRangePicker, Input, type DateRangeValue } from "@repo/ui";

export function ListFilterSearch({
  search,
  range,
  onSearch,
  onRange,
}: {
  search: string;
  range: DateRangeValue;
  onSearch: (value: string) => void;
  onRange: (next: DateRangeValue) => void;
}) {
  return (
    <>
      <Input
        label="Recherche"
        size="sm"
        type="search"
        placeholder="Référence ou libellé"
        value={search}
        data-testid="ui-lab-list-search"
        onChange={(event) => onSearch(event.target.value)}
      />
      <DateRangePicker value={range} onChange={onRange} testId="ui-lab-list-range" />
    </>
  );
}