"use client";

import { AppShellSkeleton, type AppShellLayout } from "@repo/ui";
import type { ReactNode } from "react";
import { ScreenFrameAppShell } from "./screen-frame-app-shell.tsx";

export function ScreenFrameChrome(props: {
  chromeLoading: boolean;
  layout: AppShellLayout;
  title: string;
  path: string;
  setPath: (path: string) => void;
  primaryAction?: ReactNode;
  desktop: boolean;
  children: ReactNode;
}) {
  if (props.chromeLoading) {
    return (
      <AppShellSkeleton layout={props.layout} positionMode="container">
        {props.children}
      </AppShellSkeleton>
    );
  }
  return <ScreenFrameAppShell {...props} />;
}