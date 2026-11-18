export type FakeHibpOptions = {
  leaked?: ReadonlySet<string> | readonly string[];
};

/** Deterministic leaked-password checker for unit tests (no network). */
export function createFakeHibpLeakedPasswordChecker(
  opts: FakeHibpOptions = {},
): { isLeaked: (password: string) => Promise<boolean> } {
  const set =
    opts.leaked instanceof Set
      ? opts.leaked
      : new Set(opts.leaked ?? ["Password123!"]);
  return {
    async isLeaked(password: string) {
      return set.has(password);
    },
  };
}
