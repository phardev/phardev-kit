/**
 * Lazy startup check — runs once on first action.run() / runMatrix.
 * Failure is memoized: every later run() refuses with the same error.
 */
export type ReadyGate = {
  ensureReady: () => void;
};

export function createReadyGate(check: () => void): ReadyGate {
  let status: "pending" | "ok" | "failed" = "pending";
  let failure: Error | undefined;

  return {
    ensureReady() {
      if (status === "ok") return;
      if (status === "failed") {
        throw failure ?? new Error("Core startup check failed");
      }
      try {
        check();
        status = "ok";
      } catch (err) {
        status = "failed";
        failure =
          err instanceof Error
            ? err
            : new Error("Core startup check failed", { cause: err });
        throw failure;
      }
    },
  };
}
