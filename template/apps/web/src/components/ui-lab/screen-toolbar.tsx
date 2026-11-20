"use client";

import type { AppShellLayout } from "@repo/ui";
import { ScreenPicker, StatePicker } from "./screen-toolbar-segments.tsx";
import { ShellLayoutToolbar } from "./screen-toolbar-shell-layout.tsx";
import type { ScreenId, ScreenState } from "./screen-types.ts";

type ScreenToolbarProps = {
  screen: ScreenId;
  onScreenChange: (screen: ScreenId) => void;
  state: ScreenState;
  onStateChange: (state: ScreenState) => void;
  shellLayout: AppShellLayout;
  onShellLayoutChange: (layout: AppShellLayout) => void;
};

/** Pick screen + state (+ shell layout) with pill SegmentedControls. */
export function ScreenToolbar(props: ScreenToolbarProps) {
  const { screen, onScreenChange, state, onStateChange, shellLayout, onShellLayoutChange } = props;

  return (
    <div className="flex flex-wrap items-start gap-x-10 gap-y-6" data-testid="ui-lab-screen-toolbar">
      <ScreenPicker screen={screen} onScreenChange={onScreenChange} />
      <StatePicker state={state} onStateChange={onStateChange} />
      {screen === "shell" ? (
        <ShellLayoutToolbar shellLayout={shellLayout} onShellLayoutChange={onShellLayoutChange} />
      ) : null}
    </div>
  );
}