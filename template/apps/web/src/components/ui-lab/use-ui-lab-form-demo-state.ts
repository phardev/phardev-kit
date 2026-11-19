"use client";

import { useUiLabDemoInputs } from "./use-ui-lab-demo-inputs.ts";
import { useUiLabDemoToggles } from "./use-ui-lab-demo-toggles.ts";

export function useUiLabFormDemoState() {
  return { ...useUiLabDemoToggles(), ...useUiLabDemoInputs() };
}