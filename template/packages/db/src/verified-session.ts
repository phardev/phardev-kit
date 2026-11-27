/**
 * Branded server session — only packages/auth (mint) and test-session mint it.
 * Plain `{ userId, orgId, role }` is not assignable (F-02).
 * Lives in @repo/db so `withAdminRole` can require the brand without a core cycle.
 */
declare const verifiedSessionBrand: unique symbol;

export type VerifiedSession<TRole extends string = string> = {
  readonly userId: string;
  readonly orgId: string;
  readonly role: TRole;
  readonly [verifiedSessionBrand]: typeof verifiedSessionBrand;
};
