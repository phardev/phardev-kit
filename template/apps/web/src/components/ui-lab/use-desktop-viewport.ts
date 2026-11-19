"use client";

import { useSyncExternalStore } from "react";
import { DESKTOP_QUERY } from "./screen-frame-shell-config.tsx";

function subscribeDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** `md+` viewport. Server snapshot assumes desktop (corrected right after hydration). */
export function useIsDesktopViewport(): boolean {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}