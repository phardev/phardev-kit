import { withTimeout } from "../src/timeout.ts";
import {
  probeResponseSchema,
  type ProbeResponse,
} from "./schemas.ts";

export type ProbeFetcher = (
  url: string,
  init?: RequestInit,
) => Promise<Response>;

export type ProbeClientOptions = {
  baseUrl: string;
  timeoutMs?: number;
  fetch?: ProbeFetcher;
};

export type ProbeClient = {
  ping: () => Promise<ProbeResponse>;
};

/** Typed HTTPS client — every response parsed with Zod. */
export function createProbeClient(opts: ProbeClientOptions): ProbeClient {
  const timeoutMs = opts.timeoutMs ?? 5_000;
  const fetchFn = opts.fetch ?? globalThis.fetch.bind(globalThis);
  const base = opts.baseUrl.replace(/\/$/, "");

  return {
    async ping() {
      const raw = await withTimeout(
        (signal) =>
          fetchFn(`${base}/ping`, { method: "GET", signal }).then((r) => {
            if (!r.ok) throw new Error(`probe HTTP ${r.status}`);
            return r.json();
          }),
        { ms: timeoutMs },
      );
      return probeResponseSchema.parse(raw);
    },
  };
}
