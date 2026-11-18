"use client";

import {
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn.ts";

export type SegmentedControlOption<T extends string = string> = {
  value: T;
  label: ReactNode;
  disabled?: boolean | undefined;
  /** Stable hook for tests (`data-testid` on the segment). */
  testId?: string | undefined;
};

export type SegmentedControlProps<T extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "role" | "children"
> & {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** Accessible name of the group (required: the visible label lives outside). */
  "aria-label": string;
  size?: "sm" | "md" | undefined;
};

const SIZES = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-sm",
} as const;

/**
 * Pill track + pill selection (v1.1). Implements the radio-group pattern:
 * `role="radiogroup"` / `role="radio"`, roving tabindex, ←/→/↑/↓ move **and** select,
 * Home/End jump to the first / last enabled segment. CSS transitions only.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onValueChange,
  size = "md",
  className,
  onKeyDown,
  ...props
}: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = options.findIndex((o) => o.value === value);
  // Roving tabindex target: the selected segment, else the first enabled one.
  const tabbableIndex =
    selectedIndex >= 0 && !options[selectedIndex]?.disabled
      ? selectedIndex
      : options.findIndex((o) => !o.disabled);

  function move(from: number, step: 1 | -1) {
    const count = options.length;
    for (let i = 1; i <= count; i++) {
      const next = (from + step * i + count * i) % count;
      const option = options[next];
      if (option && !option.disabled) return next;
    }
    return from;
  }

  function select(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    onValueChange(option.value);
    refs.current[index]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const current = refs.current.findIndex((el) => el === document.activeElement);
    if (current < 0) return;
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = move(current, 1);
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = move(current, -1);
    else if (event.key === "Home") next = options.findIndex((o) => !o.disabled);
    else if (event.key === "End") {
      next = options.findLastIndex((o) => !o.disabled);
    }
    if (next === null || next < 0) return;
    event.preventDefault();
    select(next);
  }

  return (
    <div
      role="radiogroup"
      data-slot="segmented-control"
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-background-subtle p-1 [scrollbar-width:none]",
        className,
      )}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={option.disabled}
            tabIndex={index === tabbableIndex ? 0 : -1}
            data-state={checked ? "checked" : "unchecked"}
            data-testid={option.testId}
            onClick={() => select(index)}
            className={cn(
              "inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap select-none",
              "transition-[color,background-color,box-shadow,scale] duration-150 ease-(--token-ease-out)",
              "active:scale-(--token-press-scale) motion-reduce:active:scale-100",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
              "disabled:pointer-events-none disabled:opacity-50",
              SIZES[size],
              checked
                ? "bg-surface text-foreground shadow-md"
                : "text-foreground-muted hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
