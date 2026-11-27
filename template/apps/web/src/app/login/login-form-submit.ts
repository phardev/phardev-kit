/** Login browser submit — AbortSignal + neutral failure message (N-03 / #94). */

export const LOGIN_UNAVAILABLE_MESSAGE =
  "Service momentanément indisponible" as const;

export const DEFAULT_LOGIN_FETCH_TIMEOUT_MS = 10_000;

export type LoginSubmitDeps = {
  email: string;
  password: string;
  /** Wall-clock deadline for the sign-in fetch. */
  timeoutMs?: number;
  fetch: typeof fetch;
  endpoint?: string;
};

/**
 * POST sign-in with AbortSignal.timeout.
 * Throws on network failure, non-OK response, or deadline exceeded.
 */
export async function submitLoginForm(deps: LoginSubmitDeps): Promise<Response> {
  const timeoutMs = deps.timeoutMs ?? DEFAULT_LOGIN_FETCH_TIMEOUT_MS;
  const endpoint = deps.endpoint ?? "/api/auth/sign-in/email";
  const res = await deps.fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: deps.email,
      password: deps.password,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error("login_failed");
  }
  return res;
}

export type LoginSubmitUiResult = {
  pending: false;
  error: string | null;
};

/**
 * Owns pending/error transitions for the login button.
 * Always returns `pending: false` (finally equivalent for callers).
 */
export async function runLoginSubmit(
  deps: LoginSubmitDeps,
): Promise<LoginSubmitUiResult> {
  try {
    await submitLoginForm(deps);
    return { pending: false, error: null };
  } catch {
    return { pending: false, error: LOGIN_UNAVAILABLE_MESSAGE };
  }
}
