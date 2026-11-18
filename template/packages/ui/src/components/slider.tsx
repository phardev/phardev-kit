"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../lib/cn.ts";

export type SliderProps = Omit<
  ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
  "value" | "defaultValue" | "onValueChange" | "onValueCommit" | "aria-label"
> & {
  /** Controlled single value. */
  value: number;
  onValueChange: (value: number) => void;
  /** Fired on pointer release / key press end. */
  onValueCommit?: ((value: number) => void) | undefined;
  /** Accessible name of the thumb (`role="slider"`). */
  "aria-label": string;
  "data-testid"?: string | undefined;
};

/**
 * Single-thumb slider (Radix, keyboard: ←/→/↑/↓ ±step, PageUp/Down ±10 steps, Home/End).
 * Soft track, round thumb, press = --token-press-scale. Thumb hook: `<data-testid>-thumb`.
 */
export function Slider({
  value,
  onValueChange,
  onValueCommit,
  className,
  "aria-label": ariaLabel,
  "data-testid": testId,
  ...props
}: SliderProps) {
  return (
    <SliderPrimitive.Root
      value={[value]}
      onValueChange={([next]) => {
        if (next !== undefined) onValueChange(next);
      }}
      onValueCommit={([next]) => {
        if (next !== undefined) onValueCommit?.(next);
      }}
      data-testid={testId}
      className={cn(
        "relative flex h-11 w-full touch-none items-center select-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 grow overflow-hidden rounded-full bg-border/70">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={ariaLabel}
        data-testid={testId ? `${testId}-thumb` : undefined}
        className={cn(
          "block size-7 rounded-full bg-surface shadow-md ring-1 ring-foreground/10",
          "transition-[box-shadow,scale] duration-150 ease-(--token-ease-out)",
          "active:scale-(--token-press-scale) motion-reduce:active:scale-100",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
          "disabled:pointer-events-none",
        )}
      />
    </SliderPrimitive.Root>
  );
}
