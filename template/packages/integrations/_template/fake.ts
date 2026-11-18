import type { ProbeClient } from "./client.ts";
import type { ProbeResponse } from "./schemas.ts";

export type FakeProbeOptions = {
  response?: ProbeResponse;
  fail?: Error;
};

/** In-memory probe — develop against this before sandbox credentials. */
export function createFakeProbeClient(
  opts: FakeProbeOptions = {},
): ProbeClient {
  const response = opts.response ?? { ok: true, id: "fake-1" };
  return {
    async ping() {
      if (opts.fail) throw opts.fail;
      return response;
    },
  };
}
