"use client";

import { SegmentedControl, type AppShellLayout } from "@repo/ui";
import { ToolbarGroup } from "./screen-toolbar-group.tsx";

const SHELL_LAYOUTS: readonly AppShellLayout[] = ["auto", "desktop", "mobile"];

const LAYOUT_LABELS: Record<AppShellLayout, string> = {
  auto: "Auto",
  desktop: "Bureau",
  mobile: "Mobile",
};

export function ShellLayoutToolbar({
  shellLayout,
  onShellLayoutChange,
}: {
  shellLayout: AppShellLayout;
  onShellLayoutChange: (layout: AppShellLayout) => void;
}) {
  return (
    <ToolbarGroup label="Mise en page">
      <SegmentedControl
        aria-label="Mise en page"
        data-testid="ui-lab-shell-layout-select"
        value={shellLayout}
        onValueChange={onShellLayoutChange}
        options={SHELL_LAYOUTS.map((l) => ({
          value: l,
          label: LAYOUT_LABELS[l],
          testId: `ui-lab-shell-layout-${l}`,
        }))}
      />
    </ToolbarGroup>
  );
}