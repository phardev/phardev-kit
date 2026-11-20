"use client";

import { Button } from "@repo/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function ListReadyPagination({
  current,
  pageCount,
  onPage,
}: {
  current: number;
  pageCount: number;
  onPage: (page: number) => void;
}) {
  return (
    <nav
      aria-label="Pagination"
      data-testid="ui-lab-list-pagination"
      className="flex items-center justify-end gap-4"
    >
      <PaginationPrev current={current} onPage={onPage} />
      <span className="text-sm text-foreground-muted" data-testid="ui-lab-list-page">
        Page {current} / {pageCount}
      </span>
      <PaginationNext current={current} pageCount={pageCount} onPage={onPage} />
    </nav>
  );
}

function PaginationPrev({ current, onPage }: { current: number; onPage: (p: number) => void }) {
  return (
    <Button
      type="button"
      variant="surface"
      size="sm"
      disabled={current <= 1}
      onClick={() => onPage(current - 1)}
      data-testid="ui-lab-list-prev"
    >
      <ChevronLeft className="size-4" aria-hidden />
      Précédent
    </Button>
  );
}

function PaginationNext({
  current,
  pageCount,
  onPage,
}: {
  current: number;
  pageCount: number;
  onPage: (p: number) => void;
}) {
  return (
    <Button
      type="button"
      variant="surface"
      size="sm"
      disabled={current >= pageCount}
      onClick={() => onPage(current + 1)}
      data-testid="ui-lab-list-next"
    >
      Suivant
      <ChevronRight className="size-4" aria-hidden />
    </Button>
  );
}