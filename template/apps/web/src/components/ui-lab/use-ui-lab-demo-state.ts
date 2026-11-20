"use client";

import { useState } from "react";
import { useUiLabFormDemo } from "./use-ui-lab-form-demo.ts";

export function useUiLabDemoState() {
  const form = useUiLabFormDemo();
  const [chips, setChips] = useState<string[]>(["actifs"]);

  function toggleChip(id: string) {
    setChips((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  return { ...form, chips, toggleChip };
}

export type UiLabDemoState = ReturnType<typeof useUiLabDemoState>;