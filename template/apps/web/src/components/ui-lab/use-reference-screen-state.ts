"use client";

import { type AppShellLayout } from "@repo/ui";
import { useState } from "react";
import type { ScreenId, ScreenState } from "./screen-types.ts";

export function useReferenceScreenState() {
  const [screen, setScreen] = useState<ScreenId>("shell");
  const [state, setState] = useState<ScreenState>("ready");
  const [shellLayout, setShellLayout] = useState<AppShellLayout>("auto");
  const [paletteOpen, setPaletteOpen] = useState(false);
  return { screen, setScreen, state, setState, shellLayout, setShellLayout, paletteOpen, setPaletteOpen };
}