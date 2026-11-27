import { configureAppRoles } from "@repo/db";
import { DEFAULT_ACTION_TIMEOUT_MS } from "./action-timeout.ts";
import type { CoreApi, CreateCoreOptions } from "./core-api.ts";
import { registerPrivateAction } from "./define-private.ts";
import { registerPublicAction } from "./define-public.ts";
import { DEFAULT_MAX_INPUT_BYTES } from "./input-size.ts";
import { assertReady, runMatrix as runMatrixImpl } from "./matrix.ts";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  paginationSchema,
} from "./pagination.ts";
import type { PermissionsTable } from "./permissions.ts";
import { createReadyGate } from "./ready-gate.ts";
import { createRegistry } from "./registry.ts";

export type { CoreApi, CreateCoreOptions } from "./core-api.ts";

export function createCore<
  const TRoles extends readonly string[],
  const TPermissions extends PermissionsTable<TRoles, string>,
  const TPublic extends readonly string[],
>(
  opts: CreateCoreOptions<TRoles, TPermissions, TPublic>,
): CoreApi<TRoles, TPermissions, TPublic> {
  if (!opts.audit) {
    throw new Error("createCore: audit (AuditWriter) is required");
  }
  if (!opts.keyProvider) {
    throw new Error("createCore: keyProvider is required");
  }
  configureAppRoles(opts.roles);
  const registry = createRegistry();
  const maxInputBytes = opts.limits?.maxInputBytes ?? DEFAULT_MAX_INPUT_BYTES;
  const actionTimeoutMs =
    opts.limits?.actionTimeoutMs ?? DEFAULT_ACTION_TIMEOUT_MS;
  const defaultPageSize = opts.limits?.defaultPageSize ?? DEFAULT_PAGE_SIZE;
  const maxPageSize = opts.limits?.maxPageSize ?? MAX_PAGE_SIZE;
  const publicNames = opts.publicActions as readonly string[];
  const permTable = opts.permissions as Record<string, readonly string[]>;
  const limits = { maxInputBytes, actionTimeoutMs };
  const ready = createReadyGate(() =>
    assertReady({ registry, publicActionNames: publicNames }),
  );
  const matrixDeps = {
    registry,
    roles: opts.roles,
    permissions: permTable,
    publicActionNames: publicNames,
    ready,
  };

  return {
    defineAction: (actionOpts) =>
      registerPrivateAction(
        {
          db: opts.db,
          permissions: permTable,
          publicActionNames: publicNames,
          limits,
          registry,
          ready,
          audit: opts.audit,
          keyProvider: opts.keyProvider,
        },
        actionOpts,
      ),
    definePublicAction: (actionOpts) =>
      registerPublicAction(
        { publicActionNames: publicNames, limits, registry, ready },
        actionOpts,
      ),
    runMatrix: (options) => runMatrixImpl(matrixDeps, options),
    paginationSchema: (pageOpts) =>
      paginationSchema({
        defaultLimit: pageOpts?.defaultLimit ?? defaultPageSize,
        maxLimit: pageOpts?.maxLimit ?? maxPageSize,
      }),
  };
}
