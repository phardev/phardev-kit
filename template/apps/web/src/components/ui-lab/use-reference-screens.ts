"use client";

import { useToast } from "@repo/ui";
import { useCallback, useMemo } from "react";
import { buildReferenceCommands } from "./reference-commands.ts";
import { navigateWithTransition } from "./navigate-with-transition.ts";
import { useReferenceScreenState } from "./use-reference-screen-state.ts";
import type { ScreenId, ScreenState } from "./screen-types.ts";

export function useReferenceScreens() {
  const { toast } = useToast();
  const ui = useReferenceScreenState();

  const changeScreen = useCallback(
    (next: ScreenId) => navigateWithTransition(() => ui.setScreen(next)),
    [ui.setScreen],
  );
  const changeState = useCallback(
    (next: ScreenState) => navigateWithTransition(() => ui.setState(next)),
    [ui.setState],
  );

  const commands = useMemo(
    () =>
      buildReferenceCommands(
        changeScreen,
        changeState,
        (title) => toast({ title, variant: "success" }),
      ),
    [changeScreen, changeState, toast],
  );

  return { ...ui, changeScreen, changeState, commands };
}