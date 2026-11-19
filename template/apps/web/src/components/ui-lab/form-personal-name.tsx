"use client";

import { Input } from "@repo/ui";
import type { FieldErrors, FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormPersonalName({
  value,
  error,
  set,
}: {
  value: string;
  error: string | undefined;
  set: SetField;
}) {
  return (
    <Input
      label="Nom"
      name="nom"
      autoComplete="name"
      placeholder="Jeanne Martin"
      value={value}
      error={error}
      onChange={(e) => set("nom", e.target.value)}
    />
  );
}