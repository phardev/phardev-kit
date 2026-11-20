"use client";

import type { ReactNode } from "react";

/** Desktop header slot for the screen primary (caller gates on desktop viewport). */
export function ScreenFrameDesktopPrimary({ action }: { action: ReactNode }) {
  return <div data-testid="ui-lab-primary-action">{action}</div>;
}
