"use client";

import { Label, Select, SelectTrigger, SelectValue } from "@repo/ui";
import { FormPriorityOptions } from "./form-priority-options.tsx";

export function FormPrioritySelect({
  value,
  onChange,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
}) {
  return (
    <>
      <Label htmlFor="form-priorite">Priorité</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          id="form-priorite"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "form-priorite-error" : undefined}
          data-testid="ui-lab-form-priorite"
        >
          <SelectValue placeholder="Choisir une priorité" />
        </SelectTrigger>
        <FormPriorityOptions />
      </Select>
    </>
  );
}