"use client";

import { Button, StatusBanner, cn } from "@repo/ui";

export function ScreenTitle({
  title,
  description,
  className,
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-col gap-2", className)}>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description ? <p className="text-sm text-foreground-muted">{description}</p> : null}
    </div>
  );
}

export function ScreenError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: (() => void) | undefined;
}) {
  return (
    <div className="flex flex-col items-start gap-6" data-testid="ui-lab-error">
      <StatusBanner
        variant="destructive"
        title="Une erreur est survenue"
        message={message}
        className="w-full"
      />
      <Button type="button" onClick={onRetry} data-testid="ui-lab-retry">
        Réessayer
      </Button>
    </div>
  );
}