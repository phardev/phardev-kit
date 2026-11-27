/**
 * Compile-time F-02 / #91: plain { orgId, userId } / unbranded actor is not
 * assignable to withAdminRole's VerifiedSession parameter.
 * If the brand is broken, @ts-expect-error becomes unused and tsc fails.
 */
import {
  withAdminRole,
  type Sql,
} from "../../../template/packages/db/src/index.ts";

declare const sql: Sql;

declare const plainIds: {
  orgId: string;
  userId: string;
};

declare const plainActor: {
  userId: string;
  orgId: string;
  role: "admin";
};

// @ts-expect-error — plain ids object must not be assignable to VerifiedSession
void withAdminRole(sql, plainIds, async () => undefined);

// @ts-expect-error — unbranded actor must not be assignable to VerifiedSession
void withAdminRole(sql, plainActor, async () => undefined);
