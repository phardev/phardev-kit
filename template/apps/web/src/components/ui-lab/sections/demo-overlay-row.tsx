"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";
import { DemoDialogBlock } from "./demo-dialog-block.tsx";

export function DemoOverlayRow({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" data-testid="ui-lab-menu">
            Menu déroulant
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => demo.setOneButtonState("success")}>
            Succès
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => demo.setOneButtonState("error")}>
            Erreur
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DemoPopover />
      <DemoDialogBlock />
      <DemoTooltipTrigger />
    </div>
  );
}

function DemoPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" data-testid="ui-lab-popover">
          Infos
        </Button>
      </PopoverTrigger>
      <PopoverContent>
        <p className="text-sm text-foreground-muted">
          Overlay Radix — position via attribut style (ADR-0029).
        </p>
      </PopoverContent>
    </Popover>
  );
}

function DemoTooltipTrigger() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="surface" data-testid="ui-lab-tooltip-trigger">
          Survoler
        </Button>
      </TooltipTrigger>
      <TooltipContent>Info-bulle Radix</TooltipContent>
    </Tooltip>
  );
}