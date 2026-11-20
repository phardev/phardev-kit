"use client";

import { type DateRangeValue } from "@repo/ui";
import { useState } from "react";
import type { DossierStatus } from "./fake-data.ts";
import type { SortDir, SortKey } from "./list-utils.ts";

export function useListReadyFilters() {
  const [chips, setChips] = useState<DossierStatus[]>([]);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRangeValue>({ from: "", to: "" });
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "date", dir: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  return { chips, setChips, search, setSearch, range, setRange, sort, setSort, page, setPage, selected, setSelected };
}