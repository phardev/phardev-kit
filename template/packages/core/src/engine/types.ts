import type {
  SensitiveCrypto,
  SensitiveReadCollector,
  TransactionSql,
} from "@repo/db";
import type { z } from "zod";
import type {
  EnqueueOutboundInput,
  EnqueueOutboundResult,
} from "./enqueue-outbound.ts";
import type { VerifiedSession } from "./session.ts";

export type CoreLimits = {
  maxInputBytes?: number;
  defaultPageSize?: number;
  maxPageSize?: number;
  /**
   * Max wall time for defineAction / definePublicAction `.run` (N-03 / #94).
   * Promise.race envelope only — does not cancel SQL; see transaction_timeout (#96).
   */
  actionTimeoutMs?: number;
};

export type ActionContext<TRole extends string = string> = {
  actor: {
    userId: string;
    orgId: string;
    role: TRole;
  };
  tx: TransactionSql;
  /** Shared collector — prefer ctx.sensitive for encrypt/decrypt. */
  sensitiveReads: SensitiveReadCollector;
  /** Envelope crypto bound to this action's read collector (only decrypt path). */
  sensitive: SensitiveCrypto;
  /** Same-transaction outbound enqueue (ADR-0022). */
  enqueueOutbound: (
    input: EnqueueOutboundInput,
  ) => Promise<EnqueueOutboundResult>;
};

export type PrivateAction<TOut, TRole extends string = string> = {
  readonly name: string;
  readonly permission: string;
  readonly kind: "private";
  run(rawInput: unknown, session: VerifiedSession<TRole>): Promise<TOut>;
};

export type PublicAction<TOut> = {
  readonly name: string;
  readonly kind: "public";
  run(rawInput: unknown): Promise<TOut>;
};

export type AnyRegisteredAction =
  | PrivateAction<unknown, string>
  | PublicAction<unknown>;

export type InferPerms<TPermissions extends Record<string, readonly string[]>> =
  TPermissions[keyof TPermissions][number];

export type ZodHandlerIn<T extends z.ZodType> = z.infer<T>;
export type ZodHandlerOut<T extends z.ZodType> = z.infer<T>;
