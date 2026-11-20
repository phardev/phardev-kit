"use client";

import { DashboardScreen } from "./dashboard-screen.tsx";
import { FormScreen } from "./form-screen.tsx";
import { ImportScreen } from "./import-screen.tsx";
import { ListScreen } from "./list-screen.tsx";
import type { ScreenId, ScreenState } from "./screen-types.ts";
import { ShellScreen } from "./shell-screen.tsx";
import type { AppShellLayout } from "@repo/ui";

type ReferenceScreenStageProps = {
  screen: ScreenId;
  state: ScreenState;
  remountKey: string;
  onStateChange: (state: ScreenState) => void;
  shellLayout: AppShellLayout;
};

export function ReferenceScreenStage({
  screen,
  state,
  remountKey,
  onStateChange,
  shellLayout,
}: ReferenceScreenStageProps) {
  const common = { key: remountKey, state, onStateChange };
  return (
    <div style={{ viewTransitionName: "ui-lab-screen" }}>
      {screen === "shell" ? <ShellScreen {...common} layout={shellLayout} /> : null}
      {screen === "list" ? <ListScreen {...common} /> : null}
      {screen === "form" ? <FormScreen {...common} /> : null}
      {screen === "import" ? <ImportScreen {...common} /> : null}
      {screen === "dashboard" ? <DashboardScreen {...common} /> : null}
    </div>
  );
}