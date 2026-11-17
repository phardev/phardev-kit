"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "../lib/cn.ts";

export type SwitchProps = ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
  label?: ReactNode | undefined;
};

export function Switch({ className, label, id, ...props }: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;

  const control = (
    <SwitchPrimitive.Root
      id={switchId}
      className={cn(
        "peer inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent bg-border",
        "transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "data-[state=checked]:bg-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-5 translate-x-0.5 rounded-full bg-background shadow-sm transition-transform data-[state=checked]:translate-x-5.5" />
    </SwitchPrimitive.Root>
  );

  if (!label) return control;
  return (
    <div className="inline-flex items-center gap-3">
      {control}
      <label htmlFor={switchId} className="text-sm text-foreground">
        {label}
      </label>
    </div>
  );
}
