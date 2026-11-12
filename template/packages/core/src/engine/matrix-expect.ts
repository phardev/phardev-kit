import type { AnyRegisteredAction } from "./types.ts";

export type MatrixVerdict = "allow" | "deny";

/** Action name → role → allow|deny. Every registered action × role required. */
export type MatrixExpectation = {
  readonly [action: string]: {
    readonly [role: string]: MatrixVerdict;
  };
};

export function assertMatrixExpectations(
  actions: readonly AnyRegisteredAction[],
  roles: readonly string[],
  expected: MatrixExpectation,
): void {
  for (const action of actions) {
    const row = expected[action.name];
    if (row == null) {
      throw new Error(
        `Matrix missing entry for action "${action.name}" — add allow/deny for every role`,
      );
    }
    for (const role of roles) {
      const verdict = row[role];
      if (verdict !== "allow" && verdict !== "deny") {
        throw new Error(
          `Matrix missing "${action.name}" × "${role}" — expected "allow" | "deny"`,
        );
      }
    }
  }
}

export function expectedOutcome(
  action: AnyRegisteredAction,
  role: string,
  permissions: Record<string, readonly string[]>,
): MatrixVerdict {
  if (action.kind === "public") return "allow";
  const allowed = permissions[role];
  if (allowed != null && allowed.includes(action.permission)) return "allow";
  return "deny";
}

export function assertMatrixMatches(
  actions: readonly AnyRegisteredAction[],
  roles: readonly string[],
  expected: MatrixExpectation,
  permissions: Record<string, readonly string[]>,
): void {
  for (const action of actions) {
    for (const role of roles) {
      const want = expected[action.name]?.[role];
      const got = expectedOutcome(action, role, permissions);
      if (want !== got) {
        throw new Error(
          `Matrix mismatch "${action.name}" × "${role}": expected ${want}, permissions imply ${got}`,
        );
      }
    }
  }
}
