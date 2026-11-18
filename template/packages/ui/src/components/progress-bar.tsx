import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";

export type ProgressBarProps = HTMLAttributes<HTMLDivElement> & {
  value: number;
  max?: number | undefined;
  label?: string | undefined;
};

export function ProgressBar({
  value,
  max = 100,
  label,
  className,
  ...props
}: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className={cn("flex flex-col gap-2", className)} {...props}>
      {label ? (
        <div className="flex justify-between text-sm">
          <span className="font-medium text-foreground">{label}</span>
          <span className="font-mono text-foreground-muted">
            {value}/{max}
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label ?? "Progression"}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="h-2 overflow-hidden rounded-full bg-background-subtle"
      >
        {/* width is data-driven — inline style (allowed by style-src-attr, ADR-0029) */}
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
