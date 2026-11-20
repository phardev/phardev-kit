"use client";

import { Avatar, FilterChip } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

const CHIP_OPTIONS = [
  ["actifs", "Actifs"],
  ["archives", "Archivés"],
  ["brouillons", "Brouillons"],
] as const;

export function DemoChipRow({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {CHIP_OPTIONS.map(([id, label]) => (
        <FilterChip key={id} active={demo.chips.includes(id)} onClick={() => demo.toggleChip(id)}>
          {label}
        </FilterChip>
      ))}
      <Avatar name="Jeanne Martin" />
      <Avatar name="Paul" size="sm" />
    </div>
  );
}