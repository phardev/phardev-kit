import {
  createAppAuth,
  type AppAuthFacade,
} from "@repo/auth";
import { loadWebEnv } from "../env.ts";

let facade: AppAuthFacade | null = null;

/** Lazy Better Auth facade — env validated on first use / instrumentation. */
export function getAuth(): AppAuthFacade {
  if (!facade) {
    loadWebEnv();
    facade = createAppAuth();
  }
  return facade;
}

export async function loadVerifiedSession() {
  const { headers } = await import("next/headers");
  return getAuth().getVerifiedSession(await headers());
}
