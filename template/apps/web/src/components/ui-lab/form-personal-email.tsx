"use client";

import { Input } from "@repo/ui";
import type { FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormPersonalEmail({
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
      label="E-mail"
      name="email"
      type="email"
      autoComplete="email"
      placeholder="jeanne@exemple.fr"
      value={value}
      error={error}
      onChange={(e) => set("email", e.target.value)}
    />
  );
}