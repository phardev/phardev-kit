"use client";

import { SelectContent, SelectItem } from "@repo/ui";
import { PRIORITES } from "./form-schema.ts";

export function FormPriorityOptions() {
  return (
    <SelectContent>
      {PRIORITES.map((p) => (
        <SelectItem key={p.value} value={p.value}>
          {p.label}
        </SelectItem>
      ))}
    </SelectContent>
  );
}