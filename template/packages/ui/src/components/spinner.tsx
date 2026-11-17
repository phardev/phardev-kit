import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";

const SIZES = {
  sm: "size-4 border-2",
  md: "size-6 border-2",
  lg: "size-8 border-2",
} as const;

export type SpinnerProps = HTMLAttributes<HTMLSpanElement> & {
  size?: keyof typeof SIZES | undefined;
};

export function Spinner({ size = "md", className, ...props }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label="Chargement"
      className={cn(
        "inline-block rounded-full border-border border-t-primary motion-safe:animate-spin",
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
