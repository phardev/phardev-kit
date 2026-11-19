"use client";

import { useToast } from "@repo/ui";
import { useState, type FormEvent } from "react";
import { onFormMetaEnter, preventDefaultSubmit, submitFormValues } from "./form-ready-actions.ts";
import { INITIAL, type FieldErrors, type FormValues } from "./form-schema.ts";

export function useFormReady() {
  const { toast } = useToast();
  const [values, setValues] = useState<FormValues>(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setSubmitted(false);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    preventDefaultSubmit(event);
    submitFormValues(values, toast, setErrors, setSubmitted);
  }

  return { values, errors, submitted, set, onSubmit, onKeyDown: onFormMetaEnter };
}