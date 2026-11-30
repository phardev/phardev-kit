import { createAppAuth } from "@repo/auth";
import { bootAuditExtraMeta } from "@repo/core";
import { createProjectCore } from "@repo/core/project";
import { createIngest, type IngestFacade } from "@repo/integrations";
import { Hono } from "hono";
import { kitConfig } from "../../../kit.config.ts";
import type { ApiEnv } from "./env.ts";
import { createBodyLimitMiddleware } from "./middleware/body-limit.ts";
import { createCorsMiddleware } from "./middleware/cors.ts";
import { neutralErrorHandler } from "./middleware/errors.ts";
import { createRateLimitMiddleware } from "./middleware/rate-limit.ts";
import { createRequestTimeoutMiddleware } from "./middleware/request-timeout.ts";
import { securityHeaders } from "./middleware/security-headers.ts";
import { mountWebhookRoute } from "./routes/webhooks.ts";

type ApiApp = {
  app: Hono;
  close: () => Promise<void>;
};

type CreateApiAppOptions = {
  ingest?: IngestFacade;
};

/**
 * Hono API porte d'entrée — métier only via core actions (ADR-0003).
 */
export function createApiApp(
  env: ApiEnv,
  options: CreateApiAppOptions = {},
): ApiApp {
  // Auth/core expect ProcessEnv (string values); ApiEnv has coerced numbers.
  const processEnv = process.env;
  bootAuditExtraMeta(kitConfig.audit.extraMetaKeys);
  const auth = createAppAuth({ env: processEnv, kit: kitConfig.auth });
  const core = createProjectCore({
    env: processEnv,
    limits: { actionTimeoutMs: kitConfig.timeouts.actionMs },
    auditExtraMetaKeys: kitConfig.audit.extraMetaKeys,
  });
  const ownsIngest = options.ingest === undefined && !!env.INGEST_DATABASE_URL;
  const ingest =
    options.ingest ??
    (env.INGEST_DATABASE_URL
      ? createIngest({
          env: processEnv,
        })
      : null);
  const app = new Hono();

  app.use("*", securityHeaders);
  app.use("*", createCorsMiddleware({ origins: env.corsOrigins }));
  app.use("*", createBodyLimitMiddleware(env.API_BODY_LIMIT_BYTES));
  app.use(
    "*",
    createRateLimitMiddleware({
      max: env.API_RATE_LIMIT_MAX,
      windowMs: env.API_RATE_LIMIT_WINDOW_MS,
    }),
  );
  app.use("*", createRequestTimeoutMiddleware(kitConfig.timeouts.apiRouteMs));
  app.onError(neutralErrorHandler);

  app.get("/health", async (c) => {
    const result = await core.health.run({});
    return c.json(result);
  });

  app.post("/actions/demo-ping", async (c) => {
    const session = await auth.getVerifiedSession(c.req.raw.headers);
    if (!session) return c.json({ error: "Unauthorized" }, 401);
    const body = await c.req.json().catch(() => ({}));
    // Auth mints VerifiedSession<string>; project roles are admin|member.
    const result = await core.demoPing.run(
      body,
      session as Parameters<typeof core.demoPing.run>[1],
    );
    return c.json(result);
  });

  if (ingest && env.WEBHOOK_PROBE_SECRET) {
    mountWebhookRoute(app, {
      ingest,
      service: "probe",
      secret: env.WEBHOOK_PROBE_SECRET,
      toleranceSec: env.WEBHOOK_TIMESTAMP_TOLERANCE_SEC,
      // Probe declares a timestamp header — absence is refused.
      requiresTimestamp: true,
    });
  }

  return {
    app,
    close: async () => {
      await auth.close();
      await core.close();
      if (ownsIngest && ingest) await ingest.close();
    },
  };
}
