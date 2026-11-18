"use client";

import { Search } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { fieldId } from "../lib/field-id.ts";
import { FormFieldError } from "./form-field-error.tsx";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  variant?: "default" | "error" | undefined;
  size?: "sm" | "md" | undefined;
  /** `pill` = fully rounded (default for `type="search"`). */
  shape?: "rounded" | "pill" | undefined;
  mono?: boolean | undefined;
  label?: string | undefined;
  /** Error message — also switches the field to the error variant. */
  error?: string | undefined;
  /** Decorative icon inside the field, before the text (pointer-events off). */
  leadingIcon?: ReactNode | undefined;
  /** Icon / control inside the field, after the text (may be interactive). */
  trailingIcon?: ReactNode | undefined;
};

const SIZES = {
  sm: "h-10 min-h-10",
  md: "h-12 min-h-12",
} as const;

export function Input({
  variant = "default",
  size = "md",
  shape,
  mono = false,
  label,
  error,
  leadingIcon,
  trailingIcon,
  className,
  id,
  type,
  "aria-describedby": describedBy,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = fieldId(id, label) ?? autoId;
  const errorId = error ? `${inputId}-error` : undefined;
  const invalid = variant === "error" || Boolean(error);
  const isSearch = type === "search";
  const pill = (shape ?? (isSearch ? "pill" : "rounded")) === "pill";
  const leading =
    leadingIcon ??
    (isSearch ? <Search className="size-4" aria-hidden /> : null);
  const hasIcons = Boolean(leading || trailingIcon);

  const field = (
    <input
      id={inputId}
      type={type}
      aria-invalid={invalid || undefined}
      aria-describedby={[describedBy, errorId].filter(Boolean).join(" ") || undefined}
      className={cn(
        "w-full border bg-surface text-sm shadow-sm placeholder:text-foreground-muted",
        "transition-[border-color,box-shadow] duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        pill ? "rounded-full px-5" : "rounded-xl px-4",
        leading ? "pl-11" : null,
        trailingIcon ? "pr-11" : null,
        mono ? "font-mono" : "font-sans",
        SIZES[size],
        invalid
          ? "border-destructive text-foreground"
          : "border-border/60 text-foreground",
        className,
      )}
      {...props}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {label}
        </label>
      ) : null}
      {hasIcons ? (
        <div className="relative" data-slot="input-field">
          {leading ? (
            <span
              data-slot="input-leading"
              className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-foreground-muted"
            >
              {leading}
            </span>
          ) : null}
          {field}
          {trailingIcon ? (
            <span
              data-slot="input-trailing"
              className="absolute inset-y-0 right-3 flex items-center text-foreground-muted"
            >
              {trailingIcon}
            </span>
          ) : null}
        </div>
      ) : (
        field
      )}
      <FormFieldError id={errorId} message={error} />
    </div>
  );
}
