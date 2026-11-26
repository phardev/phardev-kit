import {
  createAppAuth,
  type AppAuthFacade,
} from "@repo/auth";
import { kitConfig } from "../../../../kit.config.ts";
import { loadWebEnv } from "../env.ts";

let facade: AppAuthFacade | null = null;

/** Lazy Better Auth facade — WEB_APP_URL is Better Auth baseURL. */
export function getAuth(): AppAuthFacade {
  if (!facade) {
    const web = loadWebEnv();
    facade = createAppAuth({
      env: {
        ...process.env,
        BETTER_AUTH_URL: web.WEB_APP_URL,
      },
      kit: kitConfig.auth,
    });
  }
  return facade;
}

export async function loadVerifiedSession() {
  const { headers } = await import("next/headers");
  return getAuth().getVerifiedSession(await headers());
}

/** Soft-auth 2FA screen? (#90) — call from login / loaders, never proxy (F-01). */
export async function loadNeedsTwoFactorScreen() {
  const { headers } = await import("next/headers");
  return getAuth().needsTwoFactorScreen(await headers());
}
