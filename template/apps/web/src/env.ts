import { loadAuthEnv } from "@repo/auth";
import { z } from "zod";

const webExtraSchema = z.object({
  DATABASE_URL: z.string().min(1),
  /** Public app origin (trusted + BETTER_AUTH alignment). */
  WEB_APP_URL: z.string().url(),
});

export type WebEnv = ReturnType<typeof loadAuthEnv> &
  z.infer<typeof webExtraSchema>;

/**
 * Validate web env at startup — no defaults for secrets (KIT-0012).
 * Composes auth env + DATABASE_URL + WEB_APP_URL.
 */
export function loadWebEnv(source: NodeJS.ProcessEnv = process.env): WebEnv {
  const auth = loadAuthEnv(source);
  const extra = webExtraSchema.safeParse(source);
  if (!extra.success) {
    const keys = extra.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`web env invalid or missing: ${keys}`);
  }
  return { ...auth, ...extra.data };
}

/** Comfort redirects only — not a security control (F-01). Default on. */
export function comfortRedirectsEnabled(
  source: NodeJS.ProcessEnv = process.env,
): boolean {
  return source.WEB_COMFORT_REDIRECTS !== "0";
}
