"use client";

import {
  createContext,
  useContext,
  type HTMLAttributes,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
} from "react";
import { cn } from "../lib/cn.ts";

export type TableDensity = "comfortable" | "compact";

const TableDensityContext = createContext<TableDensity>("comfortable");

const HEAD_DENSITY: Record<TableDensity, string> = {
  comfortable: "h-14 px-6",
  compact: "h-10 px-4",
};

const CELL_DENSITY: Record<TableDensity, string> = {
  comfortable: "px-6 py-6",
  compact: "px-4 py-3",
};

export type TableProps = HTMLAttributes<HTMLTableElement> & {
  /**
   * `comfortable` (default): tall rows, generous padding (v1.1 « tactile et aéré »).
   * `compact`: opt-in dense rows. TableHead / TableCell inherit through context.
   */
  density?: TableDensity | undefined;
};

export function Table({
  className,
  density = "comfortable",
  ...props
}: TableProps) {
  const label =
    typeof props["aria-label"] === "string" ? props["aria-label"] : "Tableau";
  return (
    <TableDensityContext.Provider value={density}>
      <div
        className="w-full overflow-x-auto rounded-2xl border border-transparent bg-surface shadow-sm"
        role="region"
        aria-label={label}
        tabIndex={0}
        data-density={density}
      >
        <table
          className={cn("w-full border-collapse text-left text-sm", className)}
          {...props}
        />
      </div>
    </TableDensityContext.Provider>
  );
}

export function TableHeader({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn("border-b border-border/50 bg-background-subtle/60", className)}
      {...props}
    />
  );
}

export function TableBody({
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn("[&>tr:last-child]:border-0", className)} {...props} />;
}

export function TableRow({
  className,
  ...props
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        "border-b border-border/40 transition-colors duration-150 hover:bg-background-subtle/50",
        className,
      )}
      {...props}
    />
  );
}

export function TableHead({
  className,
  scope = "col",
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  const density = useContext(TableDensityContext);
  return (
    <th
      scope={scope}
      className={cn(
        "text-xs font-semibold tracking-wide text-foreground-muted uppercase",
        HEAD_DENSITY[density],
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  const density = useContext(TableDensityContext);
  return (
    <td
      className={cn("text-foreground", CELL_DENSITY[density], className)}
      {...props}
    />
  );
}
