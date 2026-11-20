import type { ZodIssue } from "zod";
import { formSchema, type FieldErrors, type FormValues } from "./form-schema.ts";

export function issuesToFieldErrors(issues: readonly ZodIssue[]): FieldErrors {
  const next: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof FormValues | undefined;
    if (key && !next[key]) next[key] = issue.message;
  }
  return next;
}

export function validateForm(values: FormValues) {
  return formSchema.safeParse(values);
}