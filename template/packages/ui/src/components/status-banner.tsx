import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { TONE_BORDER, TONE_SURFACE, TONE_TEXT, type Tone } from "../lib/tone.ts";

export type StatusBannerVariant = "default" | Tone;

export type StatusBannerProps = {
  variant?: StatusBannerVariant | undefined;
  title?: string | undefined;
  message: ReactNode;
  className?: string | undefined;
};

export function StatusBanner({
  variant = "default",
  title,
  message,
  className,
}: StatusBannerProps) {
  const tone =
    variant === "default"
      ? "border-border bg-background text-foreground"
      : cn(TONE_BORDER[variant], TONE_SURFACE[variant], TONE_TEXT[variant]);
  return (
    <div
      role={variant === "destructive" ? "alert" : "status"}
      className={cn("rounded-md border px-4 py-3 text-sm", tone, className)}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <p className={title ? "mt-0.5" : undefined}>{message}</p>
    </div>
  );
}
