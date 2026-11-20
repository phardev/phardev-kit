"use client";

import { DatePickerField, DateRangePicker } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoDateFields({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="flex flex-col gap-6">
      <DatePickerField
        label="Date"
        value={demo.date}
        onChange={demo.setDate}
        data-testid="ui-lab-datepicker-trigger"
      />
      <DateRangePicker value={demo.range} onChange={demo.setRange} testId="ui-lab-daterange" />
    </div>
  );
}