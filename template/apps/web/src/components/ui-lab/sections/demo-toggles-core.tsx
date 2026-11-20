"use client";

import { Checkbox, RadioGroup, RadioGroupItem, Switch } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoTogglesCore({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="flex flex-wrap items-start gap-10">
      <Checkbox
        label="J'accepte les conditions"
        checked={demo.checked}
        onCheckedChange={(v) => demo.setChecked(v === true)}
      />
      <Switch label="Notifications" checked={demo.notify} onCheckedChange={demo.setNotify} />
      <RadioGroup value={demo.plan} onValueChange={demo.setPlan} aria-label="Offre">
        <RadioGroupItem value="free" label="Gratuit" />
        <RadioGroupItem value="pro" label="Pro" />
        <RadioGroupItem value="team" label="Équipe" />
      </RadioGroup>
    </div>
  );
}