import type { SensitiveReadCollector, TransactionSql } from "@repo/db";
import type { z } from "zod";
import type { VerifiedSession } from "./session.ts";

export type CoreLimits = {
  maxInputBytes?: number;
  defaultPageSize?: number;
  maxPageSize?: number;
};

export type ActionContext<TRole extends string = string> = {
  actor: {
    userId: string;
    orgId: string;
    role: TRole;
  };
  tx: TransactionSql;
  /** Shared with createSensitiveCrypto({ reads }) — one audit line per action. */
  sensitiveReads: SensitiveReadCollector;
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
