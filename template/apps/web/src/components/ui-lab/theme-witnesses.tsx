"use client";

import { Button } from "@repo/ui";
import { ThemeWitnessBadges } from "./theme-witness-badges.tsx";

/** Witness strip — getComputedStyle checks against theme tokens. */
export function ThemeWitnesses({ themeName }: { themeName: string }) {
  return (
    <div
      className="flex flex-wrap items-center gap-6 rounded-2xl bg-background p-6 shadow-sm"
      data-testid={`ui-lab-theme-${themeName}`}
      data-theme={themeName}
    >
      <Button
        type="button"
        data-testid={`ui-lab-witness-primary-${themeName}`}
        data-witness="primary"
      >
        Primaire
      </Button>
      <ThemeWitnessText themeName={themeName} />
      <ThemeWitnessBorder themeName={themeName} />
      <ThemeWitnessBadges />
    </div>
  );
}

function ThemeWitnessText({ themeName }: { themeName: string }) {
  return (
    <span
      className="text-md text-foreground"
      data-testid={`ui-lab-witness-fg-${themeName}`}
      data-witness="fg"
    >
      Texte
    </span>
  );
}

function ThemeWitnessBorder({ themeName }: { themeName: string }) {
  return (
    <span
      className="rounded-xl border border-border bg-background-subtle px-4 py-2.5 text-sm text-foreground-muted"
      data-testid={`ui-lab-witness-muted-${themeName}`}
      data-witness="border"
    >
      Bordure
    </span>
  );
}