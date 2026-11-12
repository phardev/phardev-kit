"use client";

import type { ReactNode } from "react";
import { Button } from "../components/button.tsx";
import { Card, CardDescription, CardTitle } from "../components/card.tsx";
import {
  ONE_BUTTON_STATUS,
  type OneButtonState,
} from "./one-button-states.ts";

export type { OneButtonState } from "./one-button-states.ts";

export type OneButtonProps = {
  state: OneButtonState;
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void;
  status?: ReactNode;
};

/** Screen pattern: one primary action + required 4 states (KIT-0021). */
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
    <Card className="flex max-w-md flex-col gap-4">
      <CardTitle>{title}</CardTitle>
      {description ? <CardDescription>{description}</CardDescription> : null}
      <p data-testid="one-button-status" aria-live="polite">
        {status ?? ONE_BUTTON_STATUS[state]}
      </p>
      <Button
        type="button"
        onClick={onAction}
        disabled={busy}
        variant={state === "error" ? "danger" : "primary"}
        data-testid="one-button-action"
      >
        {busy ? "Patientez…" : actionLabel}
      </Button>
    </Card>
  );
}
