import { describe, expect, test, vi } from "vitest";
import {
  LOGIN_UNAVAILABLE_MESSAGE,
  runLoginSubmit,
  submitLoginForm,
} from "./login-form-submit.ts";

describe("login form submit", () => {
  test("network error → pending false + unavailable message", async () => {
    const result = await runLoginSubmit({
      email: "a@b.c",
      password: "x",
      timeoutMs: 5_000,
      fetch: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    expect(result.pending).toBe(false);
    expect(result.error).toBe(LOGIN_UNAVAILABLE_MESSAGE);
  });

  test("deadline exceeded → pending false + unavailable message", async () => {
    const result = await runLoginSubmit({
      email: "a@b.c",
      password: "x",
      timeoutMs: 20,
      fetch: (_url, init) =>
        new Promise((_resolve, reject) => {
          const signal = init?.signal;
          if (!signal) {
            reject(new Error("missing AbortSignal"));
            return;
          }
          const onAbort = () => {
            reject(
              Object.assign(new Error("The operation was aborted"), {
                name: "TimeoutError",
              }),
            );
          };
          if (signal.aborted) onAbort();
          else signal.addEventListener("abort", onAbort, { once: true });
        }),
    });
    expect(result.pending).toBe(false);
    expect(result.error).toBe(LOGIN_UNAVAILABLE_MESSAGE);
  });

  test("submitLoginForm passes AbortSignal.timeout", async () => {
    const timeoutSpy = vi
      .spyOn(AbortSignal, "timeout")
      .mockReturnValue(AbortSignal.abort());
    const fetchMock = vi.fn(async () => {
      throw new DOMException("Aborted", "AbortError");
    });
    await expect(
      submitLoginForm({
        email: "a@b.c",
        password: "x",
        timeoutMs: 1234,
        fetch: fetchMock as typeof fetch,
      }),
    ).rejects.toThrow();
    expect(timeoutSpy).toHaveBeenCalledWith(1234);
    timeoutSpy.mockRestore();
  });

  test("success → pending false + no error", async () => {
    const result = await runLoginSubmit({
      email: "a@b.c",
      password: "x",
      fetch: async () => new Response("{}", { status: 200 }),
    });
    expect(result).toEqual({ pending: false, error: null });
  });
});
