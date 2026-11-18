"use client";

import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";
import { fieldId } from "../lib/field-id.ts";
import { FormFieldError } from "./form-field-error.tsx";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  variant?: "default" | "error" | undefined;
  size?: "sm" | "md" | undefined;
  mono?: boolean | undefined;
  label?: string | undefined;
  error?: string | undefined;
};

const SIZES = {
  sm: "min-h-20 py-2",
  md: "min-h-28 py-3",
} as const;

export function Textarea({
  variant = "default",
  size = "md",
  mono = false,
  label,
  error,
  className,
  id,
  "aria-describedby": describedBy,
  ...props
}: TextareaProps) {
  const autoId = useId();
  const fieldKey = fieldId(id, label) ?? autoId;
  const errorId = error ? `${fieldKey}-error` : undefined;
  const invalid = variant === "error" || Boolean(error);

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={fieldKey} className="text-sm font-medium text-foreground">
          {label}
        </label>
      ) : null}
      <textarea
        id={fieldKey}
        aria-invalid={invalid || undefined}
        aria-describedby={[describedBy, errorId].filter(Boolean).join(" ") || undefined}
        className={cn(
          "w-full rounded-xl border bg-surface px-4 text-sm shadow-sm placeholder:text-foreground-muted",
          "transition-[border-color,box-shadow]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          "disabled:cursor-not-allowed disabled:opacity-50",
          mono ? "font-mono" : "font-sans",
          SIZES[size],
          invalid
            ? "border-destructive text-foreground"
            : "border-border/60 text-foreground",
          className,
        )}
        {...props}
      />
      <FormFieldError id={errorId} message={error} />
    </div>
  );
}
