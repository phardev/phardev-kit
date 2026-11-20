"use client";

import { LabSection } from "../lab-section.tsx";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";
import { DemoSelectCombobox } from "./demo-select-combobox.tsx";
import { DemoTogglesCore } from "./demo-toggles-core.tsx";
import { DemoSegmentedStepper } from "./demo-segmented-stepper.tsx";
import { DemoSlider } from "./demo-slider.tsx";

export function DemoTogglesPickers({ demo }: { demo: UiLabDemoState }) {
  return (
    <>
      <LabSection title="Checkbox / Switch / Radio">
        <DemoTogglesCore demo={demo} />
      </LabSection>
      <LabSection title="Segmented, stepper, slider">
        <DemoSegmentedStepper demo={demo} />
        <DemoSlider volume={demo.volume} setVolume={demo.setVolume} />
      </LabSection>
      <DemoSelectCombobox demo={demo} />
    </>
  );
}