import { flushSync } from "react-dom";

/**
 * Runs a state update inside a View Transition when the browser supports it (and the user
 * has not asked for reduced motion); otherwise runs it immediately.
 */
export function navigateWithTransition(update: () => void) {
  if (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.startViewTransition(() => {
      flushSync(update);
    });
  } else {
    update();
  }
}