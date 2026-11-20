"use client";

import { FormFieldError } from "@repo/ui";
import { FormPrioritySelect } from "./form-priority-select.tsx";
import type { FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormPriorityField({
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
      <FormPrioritySelect value={value} onChange={(v) => set("priorite", v)} invalid={!!error} />
      <FormFieldError id="form-priorite-error" message={error} />
    </div>
  );
}