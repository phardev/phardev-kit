"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  OneButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  defaultTheme,
  exampleTheme,
  themeToTokenStyle,
} from "@repo/ui";
import { useState } from "react";
import type { OneButtonState } from "@repo/ui";

/** Witness strip — getComputedStyle checks against theme tokens. */
function ThemeWitnesses({ themeName }: { themeName: string }) {
  return (
    <div
      className="flex flex-wrap items-center gap-4 rounded-md border border-border bg-bg p-4"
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
      <span
        className="text-fg text-md"
        data-testid={`ui-lab-witness-fg-${themeName}`}
        data-witness="fg"
      >
        Texte
      </span>
      <span
        className="rounded-md border border-border bg-bg-muted px-3 py-2 text-sm text-fg-muted"
        data-testid={`ui-lab-witness-muted-${themeName}`}
        data-witness="border"
      >
        Bordure
      </span>
    </div>
  );
}

/** Real Radix dropdown + popover for CSP style-src-attr checks (ADR-0029). */
export function UiLabClient() {
  const [state, setState] = useState<OneButtonState>("empty");
  return (
    <div className="flex flex-col gap-6 p-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-md font-semibold text-fg">Thème default</h2>
        <ThemeWitnesses themeName="default" />
      </section>

      <section
        className="flex flex-col gap-3 rounded-lg p-4"
        style={themeToTokenStyle(exampleTheme)}
        data-testid="ui-lab-example-scope"
      >
        <h2 className="text-md font-semibold text-fg">Thème example</h2>
        <ThemeWitnesses themeName="example" />
      </section>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" data-testid="ui-lab-menu">
            Menu déroulant
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => setState("success")}>
            Succès
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setState("error")}>
            Erreur
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost" data-testid="ui-lab-popover">
            Infos
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <p className="text-sm text-fg-muted">
            Overlay Radix — position via attribut style (ADR-0029).
          </p>
        </PopoverContent>
      </Popover>

      <OneButton
        state={state}
        title="Action unique"
        description="Pattern one-button (4 états)."
        actionLabel="Lancer"
        onAction={() => setState("loading")}
      />

      <p className="text-sm text-fg-muted" data-testid="ui-lab-token-default">
        Tokens default primary={defaultTheme.color.primary}
      </p>
    </div>
  );
}
