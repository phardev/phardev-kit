import {
  ADMIN_APP_ROLE,
  createSensitiveCrypto,
  createSensitiveReadCollector,
  withAdminRole,
  withTenantFromSession,
  type AuditWriter,
  type KeyProvider,
  type Sql,
  type TransactionSql,
} from "@repo/db";
import type { z } from "zod";
import {
  auditEntry,
  errorAuditMeta,
  isDenied,
  sensitiveMeta,
  writeActionAudit,
} from "./action-audit.ts";
import { enqueueOutbound } from "./enqueue-outbound.ts";
import { assertInputSize } from "./input-size.ts";
import { parseInput, parseOutput } from "./parse.ts";
import { assertPermitted } from "./permissions.ts";
import type { ReadyGate } from "./ready-gate.ts";
import type { VerifiedSession } from "./session.ts";
import type { ActionContext, CoreLimits } from "./types.ts";

type Handler<I extends z.ZodType, O extends z.ZodType, R extends string> = (
  input: z.infer<I>,
  ctx: ActionContext<R>,
) => Promise<z.infer<O>> | z.infer<O>;

export type RunPrivateDeps = {
  db: Sql;
  permissions: Record<string, readonly string[]>;
  limits: Required<Pick<CoreLimits, "maxInputBytes">>;
  ready: ReadyGate;
  audit: AuditWriter;
  keyProvider: KeyProvider;
};

export async function runPrivateAction<
  TInput extends z.ZodType,
  TOutput extends z.ZodType,
  TRole extends string,
>(
  deps: RunPrivateDeps,
  opts: {
    name: string;
    input: TInput;
    output: TOutput;
    permission: string;
    handler: Handler<TInput, TOutput, TRole>;
  },
  rawInput: unknown,
  session: VerifiedSession<TRole>,
): Promise<z.infer<TOutput>> {
  deps.ready.ensureReady();
  assertInputSize(rawInput, deps.limits.maxInputBytes);
  const base = {
    action: opts.name,
    actorUserId: session.userId,
    actorOrgId: session.orgId,
  };

  try {
    assertPermitted(session.role, opts.permission, deps.permissions);
  } catch (err) {
    if (isDenied(err)) {
      await writeActionAudit(deps.audit, auditEntry(base, "denied"));
    }
    throw err;
  }

  const input = parseInput(opts.input, rawInput);
  const sensitiveReads = createSensitiveReadCollector();
  const sensitive = createSensitiveCrypto(deps.keyProvider, {
    reads: sensitiveReads,
  });

  try {
    const runInTenant = async (tx: TransactionSql) => {
      const ctx: ActionContext<TRole> = {
        actor: {
          userId: session.userId,
          orgId: session.orgId,
          role: session.role,
        },
        tx,
        sensitiveReads,
        sensitive,
        enqueueOutbound: (enqueueInput) =>
          enqueueOutbound(tx, sensitive, session.orgId, enqueueInput),
      };
      return parseOutput(opts.output, await opts.handler(input, ctx));
    };
    // Reserved role: only withAdminRole may bind app.role=admin (#91 / 017).
    const out =
      session.role === ADMIN_APP_ROLE
        ? await withAdminRole(
            deps.db,
            { orgId: session.orgId, userId: session.userId },
            runInTenant,
          )
        : await withTenantFromSession(deps.db, session, runInTenant);
    await writeActionAudit(
      deps.audit,
      auditEntry(base, "allowed", sensitiveMeta(sensitiveReads.drain())),
    );
    return out;
  } catch (err) {
    await writeActionAudit(
      deps.audit,
      auditEntry(
        base,
        isDenied(err) ? "denied" : "error",
        isDenied(err) ? undefined : errorAuditMeta(err),
      ),
    );
    throw err;
  }
}
