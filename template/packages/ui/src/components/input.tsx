"use client";

import { useId, type InputHTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";
import { fieldId } from "../lib/field-id.ts";
import { FormFieldError } from "./form-field-error.tsx";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  variant?: "default" | "error" | undefined;
  size?: "sm" | "md" | undefined;
  mono?: boolean | undefined;
  label?: string | undefined;
  /** Error message — also switches the field to the error variant. */
  error?: string | undefined;
};

const SIZES = {
  sm: "h-10 min-h-10",
  md: "h-12 min-h-12",
} as const;

export function Input({
  variant = "default",
  size = "md",
  mono = false,
  label,
  error,
  className,
  id,
  "aria-describedby": describedBy,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = fieldId(id, label) ?? autoId;
  const errorId = error ? `${inputId}-error` : undefined;
  const invalid = variant === "error" || Boolean(error);

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        aria-invalid={invalid || undefined}
        aria-describedby={[describedBy, errorId].filter(Boolean).join(" ") || undefined}
        className={cn(
          "w-full rounded-md border bg-background px-3 text-sm placeholder:text-foreground-muted",
          "transition-[border-color,box-shadow]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          "disabled:cursor-not-allowed disabled:opacity-50",
          mono ? "font-mono" : "font-sans",
          SIZES[size],
          invalid
            ? "border-destructive text-foreground"
            : "border-border text-foreground",
          className,
        )}
        {...props}
      />
      <FormFieldError id={errorId} message={error} />
    </div>
  );
}
