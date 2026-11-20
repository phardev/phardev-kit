"use client";

import { AppShell, Avatar, type AppShellLayout } from "@repo/ui";
import type { ReactNode } from "react";
import {
  SHELL_BRAND_LABEL,
  SHELL_BRAND_MARK,
  SHELL_ITEMS,
  SHELL_RAIL_FOOTER,
} from "./screen-frame-shell-config.tsx";
import { MobilePrimaryBar } from "./screen-frame-mobile-primary.tsx";
import { ScreenFrameDesktopPrimary } from "./screen-frame-desktop-primary.tsx";

type ScreenFrameAppShellProps = {
  title: string;
  layout: AppShellLayout;
  path: string;
  setPath: (path: string) => void;
  primaryAction?: ReactNode;
  desktop: boolean;
  children: ReactNode;
};

export function ScreenFrameAppShell(props: ScreenFrameAppShellProps) {
  const { title, layout, path, setPath, primaryAction, desktop, children } = props;
  const desktopEnd =
    primaryAction && desktop ? <ScreenFrameDesktopPrimary action={primaryAction} /> : null;
  return (
    <AppShell
      items={SHELL_ITEMS}
      currentPath={path}
      onNavigate={setPath}
      brandMark={SHELL_BRAND_MARK}
      brandLabel={SHELL_BRAND_LABEL}
      mobileTitle={title}
      layout={layout}
      positionMode="container"
      headerEnd={<Avatar name="Jeanne Martin" size="sm" />}
      desktopHeaderEnd={desktopEnd}
      railFooter={SHELL_RAIL_FOOTER}
    >
      <div className="ui-fade-slide-in">{children}</div>
      {primaryAction && !desktop ? <MobilePrimaryBar action={primaryAction} /> : null}
    </AppShell>
  );
}
