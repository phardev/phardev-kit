"use client";

import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";
import { DemoBadgeRow } from "./demo-badge-row.tsx";
import { DemoChipRow } from "./demo-chip-row.tsx";

export function DemoBadgesChips({ demo }: { demo: UiLabDemoState }) {
  return (
    <>
      <DemoBadgeRow />
      <DemoChipRow demo={demo} />
    </>
  );
}