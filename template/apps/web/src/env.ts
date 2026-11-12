import { loadAuthEnv } from "@repo/auth";
import { z } from "zod";

const webExtraSchema = z.object({
  DATABASE_URL: z.string().min(1),
  /**
   * Public app origin — Better Auth baseURL + absolute redirects.
   * Overrides BETTER_AUTH_URL when composing auth env.
   */
  WEB_APP_URL: z.string().url(),
});

export type WebEnv = ReturnType<typeof loadAuthEnv> &
  z.infer<typeof webExtraSchema>;

/**
 * Validate web env at startup — no defaults for secrets (KIT-0012).
 * WEB_APP_URL becomes Better Auth baseURL.
 */
export function loadWebEnv(source: NodeJS.ProcessEnv = process.env): WebEnv {
  const extra = webExtraSchema.safeParse(source);
  if (!extra.success) {
    const keys = extra.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`web env invalid or missing: ${keys}`);
  }
  const auth = loadAuthEnv({
    ...source,
    BETTER_AUTH_URL: extra.data.WEB_APP_URL,
  });
  return { ...auth, ...extra.data };
}

/**
 * Comfort redirects only — not a security control (F-01).
 * Default ON when unset: comfort setting, not a secret
 * (KIT-0012 targets secrets).
 */
export function comfortRedirectsEnabled(
  source: NodeJS.ProcessEnv = process.env,
): boolean {
  return source.WEB_COMFORT_REDIRECTS !== "0";
}
