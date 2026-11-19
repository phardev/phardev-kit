"use client";

import { FormReadyFields } from "./form-ready-fields.tsx";
import { useFormReady } from "./use-form-ready.ts";

export function FormReady() {
  const form = useFormReady();
  return (
    <FormReadyFields
      values={form.values}
      errors={form.errors}
      submitted={form.submitted}
      set={form.set}
      onSubmit={form.onSubmit}
      onKeyDown={form.onKeyDown}
    />
  );
}