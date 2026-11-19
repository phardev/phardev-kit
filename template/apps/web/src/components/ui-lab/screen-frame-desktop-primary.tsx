"use client";

import type { ReactNode } from "react";

export function ScreenFrameDesktopPrimary({
  action,
  desktop,
}: {
  action?: ReactNode;
  desktop: boolean;
}) {
  if (!action || !desktop) return null;
  return <div data-testid="ui-lab-primary-action">{action}</div>;
}