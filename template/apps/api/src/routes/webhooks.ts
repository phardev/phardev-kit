import type { IngestFacade } from "@repo/integrations";
import {
  InvalidSignatureError,
  StaleWebhookError,
} from "@repo/integrations";
import type { Hono } from "hono";

export type WebhookRouteOptions = {
  ingest: IngestFacade;
  service: string;
  secret: string;
  toleranceSec: number;
};

/** Public webhook ingress — store raw first, process later (ADR-0022). */
export function mountWebhookRoute(
  app: Hono,
  opts: WebhookRouteOptions,
): void {
  app.post(`/webhooks/${opts.service}`, async (c) => {
    const rawBody = await c.req.text();
    const externalEventKey =
      c.req.header("x-event-id") ??
      c.req.header("webhook-id") ??
      c.req.header("x-request-id");
    if (!externalEventKey) {
      return c.json({ error: "Missing event id" }, 400);
    }
    const providerTimestamp =
      c.req.header("x-timestamp") ??
      c.req.header("x-webhook-timestamp") ??
      c.req.header("webhook-timestamp") ??
      null;

    try {
      const result = await opts.ingest.receiveWebhook({
        service: opts.service,
        externalEventKey,
        rawBody,
        headers: c.req.raw.headers,
        signatureHeader:
          c.req.header("x-signature") ??
          c.req.header("x-webhook-signature") ??
          null,
        secret: opts.secret,
        providerTimestamp,
        toleranceSec: opts.toleranceSec,
      });
      return c.json(
        { ok: true, status: result.status, id: result.id },
        result.status === "duplicate" ? 200 : 202,
      );
    } catch (err) {
      if (err instanceof InvalidSignatureError) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      if (err instanceof StaleWebhookError) {
        return c.json({ error: "Stale webhook" }, 400);
      }
      throw err;
    }
  });
}
