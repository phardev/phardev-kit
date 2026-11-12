import { toNextJsHandler } from "better-auth/next-js";
import type { AuthFacade } from "./create-auth.ts";

export type WebAuthHandlers = {
  GET: (request: Request) => Promise<Response>;
  POST: (request: Request) => Promise<Response>;
  PATCH: (request: Request) => Promise<Response>;
  PUT: (request: Request) => Promise<Response>;
  DELETE: (request: Request) => Promise<Response>;
};

/**
 * Next.js App Router handlers for Better Auth.
 * Apps import this — never `better-auth/next-js` directly (ADR-0006).
 */
export function toWebAuthHandlers(facade: AuthFacade): WebAuthHandlers {
  return toNextJsHandler(facade.auth) as WebAuthHandlers;
}
