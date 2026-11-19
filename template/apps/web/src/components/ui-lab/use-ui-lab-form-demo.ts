"use client";

import { useUiLabFormDemoState } from "./use-ui-lab-form-demo-state.ts";

export function useUiLabFormDemo() {
  const state = useUiLabFormDemoState();

  function fakeSave() {
    state.setSaving(true);
    setTimeout(() => state.setSaving(false), 1500);
  }

  return { ...state, fakeSave };
}