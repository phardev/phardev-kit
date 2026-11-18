import type { Theme } from "../tokens/types.ts";

/**
 * NativeWind theme mapping — stub for v1.1 (KIT-0021 / ADR-0026).
 * Not wired in v1.0; signature kept so web + mobile share one Theme type.
 */
export function themeToNativeWind(theme: Theme): never {
  void theme;
  throw new Error(
    "themeToNativeWind is reserved for v1.1 (NativeWind) — not implemented",
  );
}
