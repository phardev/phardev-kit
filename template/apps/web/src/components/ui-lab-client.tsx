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
} from "@repo/ui";
import { useState } from "react";
import type { OneButtonState } from "@repo/ui";

/** Real Radix dropdown + popover for CSP style-src-attr checks (ADR-0029). */
export function UiLabClient() {
  const [state, setState] = useState<OneButtonState>("empty");
  return (
    <div className="flex flex-col gap-6 p-6">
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
    </div>
  );
}
