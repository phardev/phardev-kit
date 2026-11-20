import type { FormEvent, KeyboardEvent } from "react";
import type { FieldErrors, FormValues } from "./form-schema.ts";
import { issuesToFieldErrors, validateForm } from "./form-submit.ts";

type ToastFn = (opts: { title: string; description: string; variant: "success" }) => void;

export function submitFormValues(
  values: FormValues,
  toast: ToastFn,
  setErrors: (e: FieldErrors) => void,
  setSubmitted: (v: boolean) => void,
) {
  const result = validateForm(values);
  if (!result.success) {
    setErrors(issuesToFieldErrors(result.error.issues));
    setSubmitted(false);
    return;
  }
  setErrors({});
  setSubmitted(true);
  toast({ title: "Dossier créé", description: "Enregistrement en cours…", variant: "success" });
}

export function onFormMetaEnter(event: KeyboardEvent<HTMLFormElement>) {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    event.currentTarget.requestSubmit();
  }
}

export function preventDefaultSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
}