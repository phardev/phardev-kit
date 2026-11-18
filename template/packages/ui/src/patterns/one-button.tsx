"use client";

import type { ReactNode } from "react";
import { Button } from "../components/button.tsx";
import { EmptyState } from "../components/empty-state.tsx";
import {
  ONE_BUTTON_STATUS,
  type OneButtonState,
} from "./one-button-states.ts";

export type { OneButtonState } from "./one-button-states.ts";

export type OneButtonProps = {
  state: OneButtonState;
  title: string;
  description?: string | undefined;
  actionLabel: string;
  onAction: () => void;
  status?: ReactNode | undefined;
};

/**
 * Screen pattern: one primary action + required 4 states (KIT-0021).
 * Thin wrapper around EmptyState (title, description, single action).
 */
export function OneButton({
  state,
  title,
  description,
  actionLabel,
  onAction,
  status,
}: OneButtonProps) {
  const busy = state === "loading";
  return (
    <EmptyState
      className="max-w-md"
      title={title}
      description={description}
      action={
        <Button
          type="button"
          onClick={onAction}
          disabled={busy}
          variant={state === "error" ? "destructive" : "primary"}
          data-testid="one-button-action"
        >
          {busy ? "Patientez…" : actionLabel}
        </Button>
      }
    >
      <p
        className="mt-3 text-sm text-foreground-muted"
        data-testid="one-button-status"
        aria-live="polite"
      >
        {status ?? ONE_BUTTON_STATUS[state]}
      </p>
    </EmptyState>
  );
}
