"use client";

import { type AppShellLayout } from "@repo/ui";
import { useState, type ReactNode } from "react";
import { SCREEN_NAV } from "./screen-frame-shell-config.tsx";
import { ScreenFrameChrome } from "./screen-frame-chrome.tsx";
import { ScreenFrameRoot } from "./screen-frame-root.tsx";
import { useIsDesktopViewport } from "./use-desktop-viewport.ts";
import type { ScreenId } from "./screen-types.ts";

export { PrimaryAction } from "./primary-action.tsx";
export { ScreenError, ScreenTitle } from "./screen-parts.tsx";

type ScreenFrameProps = {
  screen: ScreenId;
  title: string;
  layout?: AppShellLayout;
  primaryAction?: ReactNode;
  chromeLoading?: boolean;
  children: ReactNode;
};

/** Framed AppShell demo: chrome is absolute inside a relative box so it never covers the page. */
export function ScreenFrame(props: ScreenFrameProps) {
  const { screen, title, layout = "auto", primaryAction, chromeLoading = false, children } = props;
  const [path, setPath] = useState(`#${SCREEN_NAV[screen]}`);
  const viewportDesktop = useIsDesktopViewport();
  const desktop = layout === "desktop" || (layout === "auto" && viewportDesktop);

  return (
    <ScreenFrameRoot screen={screen}>
      <ScreenFrameChrome
        chromeLoading={chromeLoading}
        layout={layout}
        title={title}
        path={path}
        setPath={setPath}
        primaryAction={primaryAction}
        desktop={desktop}
      >
        {children}
      </ScreenFrameChrome>
    </ScreenFrameRoot>
  );
}