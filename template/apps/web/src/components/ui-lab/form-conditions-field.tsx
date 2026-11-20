"use client";

import { Checkbox, FormFieldError } from "@repo/ui";
import type { FieldErrors, FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormConditionsField({
  values,
  errors,
  set,
}: {
  values: FormValues;
  errors: FieldErrors;
  set: SetField;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Checkbox
        id="form-conditions"
        label="J'accepte les conditions de traitement"
        checked={values.conditions}
        aria-invalid={errors.conditions ? true : undefined}
        aria-describedby={errors.conditions ? "form-conditions-error" : undefined}
        onCheckedChange={(v) => set("conditions", v === true)}
      />
      <FormFieldError id="form-conditions-error" message={errors.conditions} />
    </div>
  );
}