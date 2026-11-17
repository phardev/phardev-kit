"use client";

import { Button, type AppShellLayout } from "@repo/ui";
import type { ReactNode } from "react";
import {
  SCREEN_IDS,
  SCREEN_LABELS,
  SCREEN_STATES,
  STATE_LABELS,
  type ScreenId,
  type ScreenState,
} from "./screen-types.ts";

export const SHELL_LAYOUTS: readonly AppShellLayout[] = ["auto", "desktop", "mobile"];

const LAYOUT_LABELS: Record<AppShellLayout, string> = {
  auto: "Auto",
  desktop: "Bureau",
  mobile: "Mobile",
};

export type ScreenToolbarProps = {
  screen: ScreenId;
  onScreenChange: (screen: ScreenId) => void;
  state: ScreenState;
  onStateChange: (state: ScreenState) => void;
  shellLayout: AppShellLayout;
  onShellLayoutChange: (layout: AppShellLayout) => void;
};

function Group({
  label,
  testId,
  children,
}: {
  label: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div role="group" aria-label={label} data-testid={testId} className="flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

/**
 * Pick screen + state (+ shell layout). Buttons with stable testids:
 * `ui-lab-screen-option-<id>`, `ui-lab-state-<state>`, `ui-lab-shell-layout-<layout>`
 * (screen content roots own `ui-lab-screen-<id>`).
 * Uses Button primary/secondary for WCAG AA contrast (not FilterChip muted fills).
 */
export function ScreenToolbar({
  screen,
  onScreenChange,
  state,
  onStateChange,
  shellLayout,
  onShellLayoutChange,
}: ScreenToolbarProps) {
  return (
    <div className="flex flex-wrap items-start gap-6" data-testid="ui-lab-screen-toolbar">
      <Group label="Écran" testId="ui-lab-screen-select">
        {SCREEN_IDS.map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={screen === id ? "primary" : "secondary"}
            aria-pressed={screen === id}
            onClick={() => onScreenChange(id)}
            className="transition-none"
            data-testid={`ui-lab-screen-option-${id}`}
          >
            {SCREEN_LABELS[id]}
          </Button>
        ))}
      </Group>
      <Group label="État" testId="ui-lab-state-select">
        {SCREEN_STATES.map((s) => (
          <Button
            key={s}
            type="button"
            size="sm"
            variant={state === s ? "primary" : "secondary"}
            aria-pressed={state === s}
            onClick={() => onStateChange(s)}
            className="transition-none"
            data-testid={`ui-lab-state-${s}`}
          >
            {STATE_LABELS[s]}
          </Button>
        ))}
      </Group>
      {screen === "shell" ? (
        <Group label="Mise en page" testId="ui-lab-shell-layout-select">
          {SHELL_LAYOUTS.map((l) => (
            <Button
              key={l}
              type="button"
              size="sm"
              variant={shellLayout === l ? "primary" : "secondary"}
              aria-pressed={shellLayout === l}
              onClick={() => onShellLayoutChange(l)}
              className="transition-none"
              data-testid={`ui-lab-shell-layout-${l}`}
            >
              {LAYOUT_LABELS[l]}
            </Button>
          ))}
        </Group>
      ) : null}
    </div>
  );
}
