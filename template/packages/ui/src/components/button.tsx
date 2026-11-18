import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, MouseEvent } from "react";
import { cn } from "../lib/cn.ts";
import { Spinner } from "./spinner.tsx";

/**
 * Pill button (v1.1 « tactile et aéré »): soft diffuse shadow instead of hard borders,
 * press = scale(var(--token-press-scale)) on the strong ease-out curve (interruptible CSS, no JS).
 */
export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center rounded-full font-semibold select-none",
    "transition-[color,background-color,box-shadow,opacity,transform,scale] duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "active:scale-(--token-press-scale) motion-reduce:transform-none motion-reduce:active:scale-100",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-busy:pointer-events-none",
  ],
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg shadow-sm hover:bg-primary-hover",
        secondary:
          "bg-background-subtle text-foreground hover:bg-primary-subtle/60",
        surface:
          "bg-surface text-foreground shadow-sm hover:bg-background-subtle",
        ghost: "bg-transparent text-foreground hover:bg-primary-subtle/50",
        destructive:
          "bg-destructive text-primary-fg shadow-sm hover:brightness-90",
      },
      size: {
        sm: "h-10 min-h-10 gap-1.5 px-4 text-sm",
        md: "h-12 min-h-12 gap-2 px-6 text-sm",
        lg: "h-14 min-h-14 gap-2 px-8 text-base",
        touch: "h-14 min-h-14 w-full gap-2 px-8 text-base",
        icon: "size-11 min-h-11 min-w-11 rounded-full p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /**
     * Shows an inline Spinner, sets `aria-busy` and blocks pointer events.
     * The button stays focusable (not `disabled`) so focus is never lost mid-action.
     */
    loading?: boolean | undefined;
  };

/** Keyboard activation (Enter / Space) must be inert too while loading. */
function blockClick(event: MouseEvent<HTMLElement>) {
  event.preventDefault();
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  type,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? type : (type ?? "button")}
      aria-busy={loading || undefined}
      data-loading={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      onClick={loading ? blockClick : onClick}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? (
            <Spinner
              size="sm"
              decorative
              className="border-current/30 border-t-current"
            />
          ) : null}
          {children}
        </>
      )}
    </Comp>
  );
}
