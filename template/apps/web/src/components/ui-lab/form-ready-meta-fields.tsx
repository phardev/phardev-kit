"use client";

import { Combobox, Switch } from "@repo/ui";
import { SERVICES } from "./fake-data.ts";
import { FormConditionsField } from "./form-conditions-field.tsx";
import { FormDateField } from "./form-date-field.tsx";
import { FormPriorityField } from "./form-priority-field.tsx";
import type { FieldErrors, FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormReadyMetaFields({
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
      <Combobox
        label="Service"
        placeholder="Choisir un service"
        options={SERVICES}
        value={values.service}
        error={errors.service}
        onChange={(v) => set("service", v)}
      />
      <FormDateField value={values.echeance} error={errors.echeance} set={set} />
      <FormPriorityField value={values.priorite} error={errors.priorite} set={set} />
      <FormConditionsField values={values} errors={errors} set={set} />
      <Switch
        label="Recevoir les notifications"
        checked={values.notifications}
        onCheckedChange={(v) => set("notifications", v)}
      />
    </>
  );
}