import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn(
        "rounded-sm bg-border/60 motion-safe:animate-pulse",
        className,
      )}
      {...props}
    />
  );
}
