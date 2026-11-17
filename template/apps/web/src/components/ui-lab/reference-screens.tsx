"use client";

import type { AppShellLayout } from "@repo/ui";
import { useState } from "react";
import { DashboardScreen } from "./dashboard-screen.tsx";
import { FormScreen } from "./form-screen.tsx";
import { ImportScreen } from "./import-screen.tsx";
import { ListScreen } from "./list-screen.tsx";
import { ScreenToolbar } from "./screen-toolbar.tsx";
import type { ScreenId, ScreenState } from "./screen-types.ts";
import { ShellScreen } from "./shell-screen.tsx";

/** Toolbar + active reference screen (fake data, no network). */
export function ReferenceScreens() {
  const [screen, setScreen] = useState<ScreenId>("shell");
  const [state, setState] = useState<ScreenState>("ready");
  const [shellLayout, setShellLayout] = useState<AppShellLayout>("auto");

  // Remount on screen/state change so local UI state (form values, confirm…) resets.
  const key = `${screen}-${state}`;

  return (
    <div className="flex flex-col gap-4" data-testid="ui-lab-screens">
      <ScreenToolbar
        screen={screen}
        onScreenChange={setScreen}
        state={state}
        onStateChange={setState}
        shellLayout={shellLayout}
        onShellLayoutChange={setShellLayout}
      />
      {screen === "shell" ? (
        <ShellScreen key={key} state={state} onStateChange={setState} layout={shellLayout} />
      ) : null}
      {screen === "list" ? <ListScreen key={key} state={state} onStateChange={setState} /> : null}
      {screen === "form" ? <FormScreen key={key} state={state} onStateChange={setState} /> : null}
      {screen === "import" ? <ImportScreen key={key} state={state} onStateChange={setState} /> : null}
      {screen === "dashboard" ? (
        <DashboardScreen key={key} state={state} onStateChange={setState} />
      ) : null}
    </div>
  );
}
