"use client";

import { Button, CommandPalette, useToast, type AppShellLayout, type CommandPaletteItem } from "@repo/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { DashboardScreen } from "./dashboard-screen.tsx";
import { FormScreen } from "./form-screen.tsx";
import { ImportScreen } from "./import-screen.tsx";
import { ListScreen } from "./list-screen.tsx";
import { ScreenToolbar } from "./screen-toolbar.tsx";
import {
  SCREEN_IDS,
  SCREEN_LABELS,
  SCREEN_STATES,
  STATE_LABELS,
  type ScreenId,
  type ScreenState,
} from "./screen-types.ts";
import { ShellScreen } from "./shell-screen.tsx";

/**
 * Runs a state update inside a View Transition when the browser supports it (and the user
 * has not asked for reduced motion); otherwise runs it immediately.
 */
function navigateWithTransition(update: () => void) {
  if (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    // flushSync: the new DOM must exist when the callback returns (snapshot of the "new" state).
    document.startViewTransition(() => {
      flushSync(update);
    });
  } else {
    update();
  }
}

/** Toolbar + active reference screen (fake data, no network). */
export function ReferenceScreens() {
  const { toast } = useToast();
  const [screen, setScreen] = useState<ScreenId>("shell");
  const [state, setState] = useState<ScreenState>("ready");
  const [shellLayout, setShellLayout] = useState<AppShellLayout>("auto");
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Remount on screen/state change so local UI state (form values, confirm…) resets.
  const key = `${screen}-${state}`;

  const changeScreen = useCallback(
    (next: ScreenId) => navigateWithTransition(() => setScreen(next)),
    [],
  );
  const changeState = useCallback(
    (next: ScreenState) => navigateWithTransition(() => setState(next)),
    [],
  );

  // Global ⌘K / Ctrl+K.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const commands = useMemo<CommandPaletteItem[]>(
    () => [
      ...SCREEN_IDS.map((id) => ({
        id: `screen-${id}`,
        label: `Aller à : ${SCREEN_LABELS[id]}`,
        onSelect: () => changeScreen(id),
      })),
      ...SCREEN_STATES.map((s) => ({
        id: `state-${s}`,
        label: `État : ${STATE_LABELS[s]}`,
        onSelect: () => changeState(s),
      })),
      {
        id: "new-dossier",
        label: "Nouveau dossier",
        onSelect: () => toast({ title: "Dossier créé", variant: "success" }),
      },
      {
        id: "export",
        label: "Exporter les indicateurs",
        onSelect: () => toast({ title: "Export prêt", variant: "success" }),
      },
    ],
    [changeScreen, changeState, toast],
  );

  return (
    <div className="flex flex-col gap-4" data-testid="ui-lab-screens">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <ScreenToolbar
          screen={screen}
          onScreenChange={changeScreen}
          state={state}
          onStateChange={changeState}
          shellLayout={shellLayout}
          onShellLayoutChange={setShellLayout}
        />
        <Button
          type="button"
          size="sm"
          variant="surface"
          aria-haspopup="dialog"
          data-testid="ui-lab-command-palette-trigger"
          onClick={() => setPaletteOpen(true)}
        >
          Commandes
          <kbd className="rounded-sm border border-border bg-background-subtle px-1.5 py-0.5 font-mono text-xs text-foreground-muted">
            ⌘K
          </kbd>
        </Button>
      </div>

      <div style={{ viewTransitionName: "ui-lab-screen" }}>
        {screen === "shell" ? (
          <ShellScreen key={key} state={state} onStateChange={changeState} layout={shellLayout} />
        ) : null}
        {screen === "list" ? (
          <ListScreen key={key} state={state} onStateChange={changeState} />
        ) : null}
        {screen === "form" ? (
          <FormScreen key={key} state={state} onStateChange={changeState} />
        ) : null}
        {screen === "import" ? (
          <ImportScreen key={key} state={state} onStateChange={changeState} />
        ) : null}
        {screen === "dashboard" ? (
          <DashboardScreen key={key} state={state} onStateChange={changeState} />
        ) : null}
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} />
    </div>
  );
}
