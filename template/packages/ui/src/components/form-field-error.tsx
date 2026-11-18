import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";

export type FormFieldErrorProps = HTMLAttributes<HTMLParagraphElement> & {
  message?: string | undefined;
};

export function FormFieldError({
  message,
  className,
  ...props
}: FormFieldErrorProps) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={cn("text-sm text-destructive", className)}
      {...props}
    >
      {message}
    </p>
  );
}
