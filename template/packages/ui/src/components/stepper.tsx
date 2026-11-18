"use client";

import { Minus, Plus } from "lucide-react";
import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";

export type StepperProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "role" | "children"
> & {
  /** Controlled value. */
  value: number;
  onValueChange: (value: number) => void;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
  /** Accessible name of the group (e.g. « Quantité »). */
  "aria-label": string;
  decrementLabel?: string | undefined;
  incrementLabel?: string | undefined;
  /** Display override (units, padding…). */
  formatValue?: ((value: number) => string) | undefined;
};

/**
 * − / value / + with pill buttons. At a bound the button is `aria-disabled` (not `disabled`)
 * so keyboard focus is never dropped while repeatedly pressing. Test hooks derive from
 * `data-testid`: `<id>-decrement`, `<id>-value`, `<id>-increment`.
 */
export function Stepper({
  value,
  onValueChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  decrementLabel = "Diminuer",
  incrementLabel = "Augmenter",
  formatValue,
  className,
  "aria-label": ariaLabel,
  "data-testid": testId,
  ...props
}: StepperProps & { "data-testid"?: string }) {
  const atMin = value - step < min;
  const atMax = value + step > max;
  const change = (delta: number) =>
    onValueChange(Math.min(max, Math.max(min, value + delta)));
  const hook = (suffix: string) => (testId ? `${testId}-${suffix}` : undefined);

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-testid={testId}
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-background-subtle p-1",
        className,
      )}
      {...props}
    >
      <Button
        type="button"
        variant="surface"
        size="icon"
        aria-label={`${decrementLabel} — ${ariaLabel}`}
        aria-disabled={atMin || undefined}
        data-testid={hook("decrement")}
        className={cn(atMin && "pointer-events-none opacity-50")}
        onClick={() => {
          if (!atMin) change(-step);
        }}
      >
        <Minus className="size-4" aria-hidden />
      </Button>
      <output
        aria-live="polite"
        data-testid={hook("value")}
        className="min-w-12 text-center font-mono text-base font-semibold text-foreground tabular-nums"
      >
        {formatValue ? formatValue(value) : value}
      </output>
      <Button
        type="button"
        variant="surface"
        size="icon"
        aria-label={`${incrementLabel} — ${ariaLabel}`}
        aria-disabled={atMax || undefined}
        data-testid={hook("increment")}
        className={cn(atMax && "pointer-events-none opacity-50")}
        onClick={() => {
          if (!atMax) change(step);
        }}
      >
        <Plus className="size-4" aria-hidden />
      </Button>
    </div>
  );
}
