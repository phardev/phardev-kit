"use client";

import { FormPersonalEmail } from "./form-personal-email.tsx";
import { FormPersonalMessage } from "./form-personal-message.tsx";
import { FormPersonalName } from "./form-personal-name.tsx";
import type { FieldErrors, FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormReadyPersonalFields({
  values,
  errors,
  set,
}: {
  values: FormValues;
  errors: FieldErrors;
  set: SetField;
}) {
  return (
    <>
      <FormPersonalName value={values.nom} error={errors.nom} set={set} />
      <FormPersonalEmail value={values.email} error={errors.email} set={set} />
      <FormPersonalMessage value={values.message} error={errors.message} set={set} />
    </>
  );
}