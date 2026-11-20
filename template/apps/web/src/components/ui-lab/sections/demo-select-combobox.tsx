"use client";

import { Combobox, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui";
import { FRUITS } from "../ui-lab-demo-constants.ts";
import { LabSection } from "../lab-section.tsx";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoSelectCombobox({ demo }: { demo: UiLabDemoState }) {
  return (
    <>
      <LabSection title="Select">
        <Select value={demo.selectValue} onValueChange={demo.setSelectValue}>
          <SelectTrigger aria-label="Choix" data-testid="ui-lab-select">
            <SelectValue placeholder="Choisir…" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Option A</SelectItem>
            <SelectItem value="b">Option B</SelectItem>
            <SelectItem value="c">Option C</SelectItem>
          </SelectContent>
        </Select>
      </LabSection>
      <LabSection title="Combobox">
        <Combobox
          label="Fruit"
          placeholder="Choisir un fruit"
          value={demo.fruit}
          onChange={demo.setFruit}
          options={[...FRUITS]}
          data-testid="ui-lab-combobox"
        />
      </LabSection>
    </>
  );
}