"use client";

import type { ReactNode } from "react";
import type { ScreenId } from "./screen-types.ts";

export function ScreenFrameRoot({ screen, children }: { screen: ScreenId; children: ReactNode }) {
  return (
    <div
      data-testid={`ui-lab-screen-${screen}`}
      className="relative h-160 overflow-hidden rounded-2xl border border-transparent bg-background shadow-lg"
    >
      {children}
    </div>
  );
}