/**
 * Application roles for `withTenant` / `app.role` (ADR-0007).
 * Configured from `kit.config.ts` `appRoles` (KIT-0020) — no built-in default list.
 */

let configuredRoles: readonly string[] | null = null;

export class AppRolesConfigError extends Error {
  readonly code = "APP_ROLES_CONFIG";
  constructor(message: string) {
    super(message);
    this.name = "AppRolesConfigError";
  }
}

/**
 * Load roles from kit.config (or a test fixture). Must be a non-empty list.
 * Call once at process startup before any withTenant.
 */
export function configureAppRoles(roles: readonly string[] | undefined | null): void {
  if (roles == null || roles.length === 0) {
    throw new AppRolesConfigError(
      "kit.config.ts appRoles must be a non-empty array (KIT-0020). No default list — declare project roles explicitly (example: [\"member\", \"admin\"]).",
    );
  }
  for (const role of roles) {
    if (typeof role !== "string" || role.trim() === "") {
      throw new AppRolesConfigError(
        "kit.config.ts appRoles entries must be non-empty strings",
      );
    }
  }
  configuredRoles = Object.freeze([...roles]);
}

/** Reset configuration (tests only). */
export function resetAppRolesForTests(): void {
  configuredRoles = null;
}

export function getAppRoles(): readonly string[] {
  if (configuredRoles == null || configuredRoles.length === 0) {
    throw new AppRolesConfigError(
      "appRoles not configured — call configureAppRoles(kitConfig.appRoles) at startup",
    );
  }
  return configuredRoles;
}

export function isAppRole(value: string): boolean {
  return getAppRoles().includes(value);
}
