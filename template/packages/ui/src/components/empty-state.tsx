import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { Card } from "./card.tsx";

export type EmptyStateProps = {
  title: string;
  description?: string | undefined;
  icon?: ReactNode | undefined;
  /**
   * Single primary action (one-button pattern, KIT-0021).
   * Pass either `action` (a ReactNode — keep it to ONE button) or `actionLabel` + `onAction`.
   */
  action?: ReactNode | undefined;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  /** Disable the generated action button (e.g. loading state). */
  actionDisabled?: boolean | undefined;
  /** Variant of the generated action button. */
  actionVariant?: "primary" | "destructive" | undefined;
  className?: string | undefined;
  children?: ReactNode | undefined;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  actionLabel,
  onAction,
  actionDisabled,
  actionVariant = "primary",
  className,
  children,
}: EmptyStateProps) {
  const resolvedAction =
    action ??
    (actionLabel ? (
      <Button
        type="button"
        variant={actionVariant}
        onClick={onAction}
        disabled={actionDisabled}
      >
        {actionLabel}
      </Button>
    ) : null);

  return (
    <Card
      className={cn("flex flex-col items-center px-8 py-16 text-center", className)}
    >
      {icon ? (
        <div aria-hidden className="mb-4">
          {icon}
        </div>
      ) : (
        <div
          aria-hidden
          className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-background-subtle"
        >
          <Inbox className="size-8 text-foreground-muted" strokeWidth={1.75} />
        </div>
      )}
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-md text-sm text-foreground-muted">
          {description}
        </p>
      ) : null}
      {children}
      {resolvedAction ? <div className="mt-6">{resolvedAction}</div> : null}
    </Card>
  );
}
