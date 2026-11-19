"use client";

import { Button, Tooltip, TooltipContent, TooltipTrigger, type ButtonProps } from "@repo/ui";
import type { ReactNode } from "react";

type PrimaryActionProps = Omit<ButtonProps, "children" | "size"> & {
  label: ReactNode;
  tooltip?: string | undefined;
  size?: ButtonProps["size"];
};

/** The single primary button of a screen (same slot on every screen). */
export function PrimaryAction({ label, tooltip, size = "sm", ...buttonProps }: PrimaryActionProps) {
  const button = (
    <Button type="button" size={size} {...buttonProps}>
      {label}
    </Button>
  );
  if (!tooltip) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="bottom">{tooltip}</TooltipContent>
    </Tooltip>
  );
}