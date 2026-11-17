import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn.ts";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center rounded-md font-semibold",
    "transition-[color,background-color,border-color,box-shadow,opacity,transform,scale]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "active:scale-[0.985] motion-reduce:transform-none",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg shadow-sm hover:bg-primary-hover",
        secondary:
          "border border-border bg-background-subtle text-foreground hover:border-primary/25 hover:bg-primary-subtle/50",
        surface:
          "border border-border bg-background text-foreground shadow-sm hover:border-primary/20 hover:bg-background-subtle",
        ghost:
          "bg-transparent text-foreground hover:bg-primary-subtle/50",
        destructive:
          "bg-destructive text-primary-fg shadow-sm hover:brightness-90",
      },
      size: {
        sm: "h-10 min-h-10 gap-1.5 px-3 text-sm",
        md: "h-12 min-h-12 gap-2 px-4 text-sm",
        lg: "h-14 min-h-14 gap-2 px-6 text-base",
        touch: "h-14 min-h-14 w-full gap-2 px-6 text-base",
        icon: "size-10 min-h-10 min-w-10 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
