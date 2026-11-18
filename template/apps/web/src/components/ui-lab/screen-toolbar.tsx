"use client";

import { SegmentedControl, type AppShellLayout } from "@repo/ui";
import type { ReactNode } from "react";
import {
  SCREEN_IDS,
  SCREEN_LABELS,
  SCREEN_STATES,
  STATE_LABELS,
  type ScreenId,
  type ScreenState,
} from "./screen-types.ts";

export const SHELL_LAYOUTS: readonly AppShellLayout[] = ["auto", "desktop", "mobile"];

const LAYOUT_LABELS: Record<AppShellLayout, string> = {
  auto: "Auto",
  desktop: "Bureau",
  mobile: "Mobile",
};

export type ScreenToolbarProps = {
  screen: ScreenId;
  onScreenChange: (screen: ScreenId) => void;
  state: ScreenState;
  onStateChange: (state: ScreenState) => void;
  shellLayout: AppShellLayout;
  onShellLayoutChange: (layout: AppShellLayout) => void;
};

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-3">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {children}
    </div>
  );
}

/**
 * Pick screen + state (+ shell layout) with pill SegmentedControls (radiogroup, ←/→).
 * Stable testids on each segment: `ui-lab-screen-option-<id>`, `ui-lab-state-<state>`,
 * `ui-lab-shell-layout-<layout>`; groups: `ui-lab-screen-select`, `ui-lab-state-select`,
 * `ui-lab-shell-layout-select` (screen content roots own `ui-lab-screen-<id>`).
 */
export function ScreenToolbar({
  screen,
  onScreenChange,
  state,
  onStateChange,
  shellLayout,
  onShellLayoutChange,
}: ScreenToolbarProps) {
  return (
    <div className="flex flex-wrap items-start gap-x-10 gap-y-6" data-testid="ui-lab-screen-toolbar">
      <Group label="Écran">
        <SegmentedControl
          aria-label="Écran"
          data-testid="ui-lab-screen-select"
          value={screen}
          onValueChange={onScreenChange}
          options={SCREEN_IDS.map((id) => ({
            value: id,
            label: SCREEN_LABELS[id],
            testId: `ui-lab-screen-option-${id}`,
          }))}
        />
      </Group>
      <Group label="État">
        <SegmentedControl
          aria-label="État"
          data-testid="ui-lab-state-select"
          value={state}
          onValueChange={onStateChange}
          options={SCREEN_STATES.map((s) => ({
            value: s,
            label: STATE_LABELS[s],
            testId: `ui-lab-state-${s}`,
          }))}
        />
      </Group>
      {screen === "shell" ? (
        <Group label="Mise en page">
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
        </Group>
      ) : null}
    </div>
  );
}
