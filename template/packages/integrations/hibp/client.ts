import { TimeoutError, withTimeout } from "../src/timeout.ts";
import { hibpPrefixAndSuffix, sha1HexUpper } from "./hash.ts";
import { hibpRangeLineSchema } from "./schemas.ts";

export type HibpFetcher = (
  url: string,
  init?: RequestInit,
) => Promise<Response>;

export type HibpCheckerOptions = {
  timeoutMs?: number;
  baseUrl?: string;
  fetch?: HibpFetcher;
  /** Called when the range request times out — password is allowed. */
  onTimeout?: (info: { timeoutMs: number }) => void;
};

/**
 * Have I Been Pwned range API (k-anonymity).
 * On timeout: allow password + warning (ADR-0006).
 */
export function createHibpLeakedPasswordChecker(
  opts: HibpCheckerOptions = {},
): { isLeaked: (password: string) => Promise<boolean> } {
  const timeoutMs = opts.timeoutMs ?? 5_000;
  const base = (opts.baseUrl ?? "https://api.pwnedpasswords.com").replace(
    /\/$/,
    "",
  );
  const fetchFn = opts.fetch ?? globalThis.fetch.bind(globalThis);

  return {
    async isLeaked(password: string) {
      const { prefix, suffix } = hibpPrefixAndSuffix(sha1HexUpper(password));
      try {
        const body = await withTimeout(
          async (signal) => {
            const res = await fetchFn(`${base}/range/${prefix}`, {
              method: "GET",
              headers: { "Add-Padding": "true" },
              signal,
            });
            if (!res.ok) throw new Error(`HIBP HTTP ${res.status}`);
            return res.text();
          },
          { ms: timeoutMs },
        );
        return rangeContainsSuffix(body, suffix);
      } catch (err) {
        if (err instanceof TimeoutError) {
          opts.onTimeout?.({ timeoutMs });
          return false;
        }
        throw err;
      }
    },
  };
}

function rangeContainsSuffix(body: string, suffix: string): boolean {
  const want = suffix.toUpperCase();
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const parsed = hibpRangeLineSchema.safeParse(line);
    if (!parsed.success) continue;
    const [got] = parsed.data.split(":");
    if (got?.toUpperCase() === want) return true;
  }
  return false;
}
