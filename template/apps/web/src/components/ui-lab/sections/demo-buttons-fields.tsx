"use client";

import { LabSection } from "../lab-section.tsx";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";
import { DemoButtonVariants } from "./demo-button-variants.tsx";
import { DemoInputFields } from "./demo-input-fields.tsx";

export function DemoButtonsFields({ demo }: { demo: UiLabDemoState }) {
  return (
    <>
      <LabSection title="Boutons">
        <DemoButtonVariants demo={demo} />
      </LabSection>
      <LabSection title="Champs">
        <DemoInputFields demo={demo} />
      </LabSection>
    </>
  );
}