"use client";

import { StatusBanner } from "@repo/ui";
import { FormReadyMetaFields } from "./form-ready-meta-fields.tsx";
import { FormReadyPersonalFields } from "./form-ready-personal-fields.tsx";
import { FORM_ID, type FieldErrors, type FormValues } from "./form-schema.ts";

type FormReadyFieldsProps = {
  values: FormValues;
  errors: FieldErrors;
  submitted: boolean;
  set: <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLFormElement>) => void;
};

export function FormReadyFields(props: FormReadyFieldsProps) {
  const { values, errors, submitted, set, onSubmit, onKeyDown } = props;
  return (
    <form
      id={FORM_ID}
      noValidate
      onSubmit={onSubmit}
      onKeyDown={onKeyDown}
      data-testid="ui-lab-form"
      aria-label="Nouveau dossier"
      className="ui-crossfade grid max-w-xl gap-6"
    >
      {submitted ? (
        <StatusBanner
          variant="success"
          title="Dossier enregistré"
          message="Les données saisies sont valides (démonstration, rien n'est envoyé)."
        />
      ) : null}
      <FormReadyPersonalFields values={values} errors={errors} set={set} />
      <FormReadyMetaFields values={values} errors={errors} set={set} />
    </form>
  );
}