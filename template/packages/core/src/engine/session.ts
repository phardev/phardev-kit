/**
 * Branded server session — only packages/auth (4c) and test-session mint it.
 * Plain `{ userId, orgId, role }` is not assignable (F-02).
 */
declare const verifiedSessionBrand: unique symbol;

export type VerifiedSession<TRole extends string = string> = {
  readonly userId: string;
  readonly orgId: string;
  readonly role: TRole;
  readonly [verifiedSessionBrand]: typeof verifiedSessionBrand;
};
