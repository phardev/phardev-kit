import { ForbiddenError } from "./errors.ts";

export type PermissionsTable<
  TRoles extends readonly string[],
  TPerm extends string,
> = { readonly [R in TRoles[number]]: readonly TPerm[] };

export function assertPermitted(
  role: string,
  permission: string,
  table: Record<string, readonly string[]>,
): void {
  const allowed = table[role];
  if (allowed == null || !allowed.includes(permission)) {
    throw new ForbiddenError();
  }
}
