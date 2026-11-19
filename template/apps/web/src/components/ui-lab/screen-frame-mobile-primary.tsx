"use client";

import type { ReactNode } from "react";

export function MobilePrimaryBar({ action }: { action: ReactNode }) {
  return (
    <div
      data-testid="ui-lab-primary-action"
      className="sticky bottom-16 z-10 -mx-5 mt-8 border-t border-border/40 bg-surface p-4 pb-[max(var(--token-space-3),env(safe-area-inset-bottom))]"
    >
      {action}
    </div>
  );
}