"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "../lib/cn.ts";

export function RadioGroup({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

export type RadioGroupItemProps = ComponentPropsWithoutRef<
  typeof RadioGroupPrimitive.Item
> & {
  label?: ReactNode | undefined;
};

export function RadioGroupItem({
  className,
  label,
  id,
  ...props
}: RadioGroupItemProps) {
  const autoId = useId();
  const itemId = id ?? autoId;

  const radio = (
    <RadioGroupPrimitive.Item
      id={itemId}
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-background",
        "transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "data-[state=checked]:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="size-2.5 rounded-full bg-primary" />
    </RadioGroupPrimitive.Item>
  );

  if (!label) return radio;
  return (
    <div className="inline-flex items-center gap-2">
      {radio}
      <label htmlFor={itemId} className="text-sm text-foreground">
        {label}
      </label>
    </div>
  );
}
