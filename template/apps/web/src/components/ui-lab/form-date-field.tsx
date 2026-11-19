"use client";

import { DatePickerField, FormFieldError } from "@repo/ui";
import type { FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormDateField({
  value,
  error,
  set,
}: {
  value: string;
  error: string | undefined;
  set: SetField;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <DatePickerField label="Échéance" value={value} onChange={(v) => set("echeance", v)} />
      <FormFieldError id="form-echeance-error" message={error} />
    </div>
  );
}