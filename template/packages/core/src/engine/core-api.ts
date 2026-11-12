import type { AuditWriter, KeyProvider, Sql } from "@repo/db";
import type { z } from "zod";
import type { RunMatrixOptions } from "./matrix.ts";
import type { paginationSchema } from "./pagination.ts";
import type { PermissionsTable } from "./permissions.ts";
import type {
  ActionContext,
  CoreLimits,
  InferPerms,
  PrivateAction,
  PublicAction,
} from "./types.ts";

export type CreateCoreOptions<
  TRoles extends readonly string[],
  TPermissions extends PermissionsTable<TRoles, string>,
  TPublic extends readonly string[],
> = {
  db: Sql;
  roles: TRoles;
  permissions: TPermissions;
  publicActions: TPublic;
  limits?: CoreLimits;
  /** Required — append-only audit; writes outside the business tx. */
  audit: AuditWriter;
  /** Required — binds ctx.sensitive encrypt/decrypt for this core. */
  keyProvider: KeyProvider;
};

export type CoreApi<
  TRoles extends readonly string[],
  TPermissions extends PermissionsTable<TRoles, string>,
  TPublic extends readonly string[],
> = {
  defineAction: <
    TName extends string,
    TInput extends z.ZodType,
    TOutput extends z.ZodType,
  >(opts: {
    name: TName;
    input: TInput;
    output: TOutput;
    permission: InferPerms<TPermissions>;
    handler: (
      input: z.infer<TInput>,
      ctx: ActionContext<TRoles[number]>,
    ) => Promise<z.infer<TOutput>> | z.infer<TOutput>;
  }) => PrivateAction<z.infer<TOutput>, TRoles[number]>;

  definePublicAction: <
    TName extends TPublic[number],
    TInput extends z.ZodType,
    TOutput extends z.ZodType,
  >(opts: {
    name: TName;
    input: TInput;
    output: TOutput;
    handler: (
      input: z.infer<TInput>,
    ) => Promise<z.infer<TOutput>> | z.infer<TOutput>;
  }) => PublicAction<z.infer<TOutput>>;

  runMatrix: (options: RunMatrixOptions) => Promise<void>;

  /** Pagination Zod schema using this core's defaultPageSize / maxPageSize. */
  paginationSchema: (
    opts?: Parameters<typeof paginationSchema>[0],
  ) => ReturnType<typeof paginationSchema>;
};
