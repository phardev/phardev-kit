import {
  assertSessionRoleSource,
  SessionRoleSourceConfigError,
} from "@repo/db";
import type { AuthKitConfig } from "./auth-config.ts";

/** Startup checks for resolveSessionRole / sessionRoleSource. */
export function assertAuthKitConfig(kit: AuthKitConfig): void {
  if (kit.resolveSessionRole && !kit.sessionRoleSource) {
    throw new SessionRoleSourceConfigError(
      "sessionRoleSource is required when resolveSessionRole is set",
    );
  }
  if (kit.sessionRoleSource) {
    assertSessionRoleSource(kit.sessionRoleSource);
  }
}
