import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";
import { TONE_TEXT } from "../lib/tone.ts";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "primary-solid"
  | "success"
  | "warning"
  | "destructive"
  | "info";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant | undefined;
  size?: "sm" | "md" | undefined;
  dot?: boolean | undefined;
};

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: "bg-background-subtle text-foreground-muted",
  primary: "bg-primary-subtle text-primary-hover",
  "primary-solid": "bg-primary text-primary-fg",
  success: `bg-success-muted ${TONE_TEXT.success}`,
  warning: `bg-warning-muted ${TONE_TEXT.warning}`,
  destructive: `bg-destructive-muted ${TONE_TEXT.destructive}`,
  info: `bg-info-muted ${TONE_TEXT.info}`,
};

const SIZES = {
  sm: "gap-1 px-2 py-0 text-xs leading-5",
  md: "gap-1.5 px-2.5 py-0.5 text-sm",
} as const;

export function Badge({
  variant = "neutral",
  size = "md",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        SIZES[size],
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      ) : null}
      {children}
    </span>
  );
}
