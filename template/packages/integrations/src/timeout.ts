/** Fail after ms — required on every external call (KIT-0016). */
export class TimeoutError extends Error {
  readonly code = "EXTERNAL_TIMEOUT";
  constructor(ms: number) {
    super(`external call exceeded ${ms}ms`);
    this.name = "TimeoutError";
  }
}

export type TimeoutOptions = {
  ms: number;
  signal?: AbortSignal;
};

/**
 * Race `work` against a timer. Passes AbortSignal when the work accepts one.
 */
export async function withTimeout<T>(
  work: (signal: AbortSignal) => Promise<T>,
  opts: TimeoutOptions,
): Promise<T> {
  const { ms } = opts;
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new Error("withTimeout: ms must be a positive number");
  }
  const ac = new AbortController();
  const onParentAbort = () => ac.abort();
  opts.signal?.addEventListener("abort", onParentAbort, { once: true });

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work(ac.signal),
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          ac.abort();
          reject(new TimeoutError(ms));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onParentAbort);
  }
}
