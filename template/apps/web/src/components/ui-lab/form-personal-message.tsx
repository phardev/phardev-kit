"use client";

import { Textarea } from "@repo/ui";
import type { FormValues } from "./form-schema.ts";

type SetField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;

export function FormPersonalMessage({
  value,
  error,
  set,
}: {
  value: string;
  error: string | undefined;
  set: SetField;
}) {
  return (
    <Textarea
      label="Message"
      name="message"
      placeholder="Décrivez le dossier…"
      value={value}
      error={error}
      onChange={(e) => set("message", e.target.value)}
    />
  );
}