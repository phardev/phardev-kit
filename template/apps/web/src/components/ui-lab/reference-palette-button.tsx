"use client";

import { Button } from "@repo/ui";

export function ReferencePaletteButton({ onOpen }: { onOpen: () => void }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="surface"
      aria-haspopup="dialog"
      data-testid="ui-lab-command-palette-trigger"
      onClick={onOpen}
    >
      Commandes
      <kbd className="rounded-full bg-background-subtle px-2 py-0.5 font-mono text-xs text-foreground-muted">
        ⌘K
      </kbd>
    </Button>
  );
}