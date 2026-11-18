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
        "peer inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-border",
        "transition-[background-color,box-shadow,scale] duration-200 ease-(--token-ease-out) active:scale-(--token-press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "data-[state=checked]:bg-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-6 translate-x-0.5 rounded-full bg-surface shadow-md transition-transform duration-200 ease-(--token-ease-out) data-[state=checked]:translate-x-5.5" />
    </SwitchPrimitive.Root>
  );

  if (!label) return control;
  return (
    <div className="inline-flex items-center gap-4">
      {control}
      <label htmlFor={switchId} className="text-sm text-foreground">
        {label}
      </label>
    </div>
  );
}
