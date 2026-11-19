"use client";

import { SegmentedControl } from "@repo/ui";
import {
  SCREEN_IDS,
  SCREEN_LABELS,
  SCREEN_STATES,
  STATE_LABELS,
  type ScreenId,
  type ScreenState,
} from "./screen-types.ts";
import { ToolbarGroup } from "./screen-toolbar-group.tsx";

export function ScreenPicker({
  screen,
  onScreenChange,
}: {
  screen: ScreenId;
  onScreenChange: (screen: ScreenId) => void;
}) {
  return (
    <ToolbarGroup label="Écran">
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
    </ToolbarGroup>
  );
}

export function StatePicker({
  state,
  onStateChange,
}: {
  state: ScreenState;
  onStateChange: (state: ScreenState) => void;
}) {
  return (
    <ToolbarGroup label="État">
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
    </ToolbarGroup>
  );
}