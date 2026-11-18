import type { ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";

export type FilterChipProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick"
> & {
  active: boolean;
  onClick: () => void;
};

/** Toggle chip — `aria-pressed` reflects the active state. */
export function FilterChip({
  active,
  onClick,
  className,
  children,
  type = "button",
  ...props
}: FilterChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center rounded-full px-5 text-sm font-medium select-none",
        "transition-[color,background-color,box-shadow,transform,scale] duration-150 active:scale-(--token-press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active
          ? "bg-primary font-semibold text-primary-fg shadow-sm"
          : "bg-surface font-medium text-foreground shadow-sm hover:bg-background-subtle",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
