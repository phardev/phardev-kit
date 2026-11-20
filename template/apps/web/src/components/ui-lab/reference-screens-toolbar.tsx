"use client";

import { type AppShellLayout } from "@repo/ui";
import { ReferencePaletteButton } from "./reference-palette-button.tsx";
import { ScreenToolbar } from "./screen-toolbar.tsx";
import type { ScreenId, ScreenState } from "./screen-types.ts";

export function ReferenceScreensToolbar(props: {
  screen: ScreenId;
  changeScreen: (id: ScreenId) => void;
  state: ScreenState;
  changeState: (s: ScreenState) => void;
  shellLayout: AppShellLayout;
  setShellLayout: (l: AppShellLayout) => void;
  onOpenPalette: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-6">
      <ScreenToolbar
        screen={props.screen}
        onScreenChange={props.changeScreen}
        state={props.state}
        onStateChange={props.changeState}
        shellLayout={props.shellLayout}
        onShellLayoutChange={props.setShellLayout}
      />
      <ReferencePaletteButton onOpen={props.onOpenPalette} />
    </div>
  );
}