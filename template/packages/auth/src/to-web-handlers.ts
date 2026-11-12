import { toNextJsHandler } from "better-auth/next-js";
import type { AuthFacade } from "./create-auth.ts";
import {
  isAllowedWebAuthPath,
  webAuthRelativePath,
} from "./web-auth-paths.ts";

export type WebAuthHandlers = {
  GET: (request: Request) => Promise<Response>;
  POST: (request: Request) => Promise<Response>;
  PATCH: (request: Request) => Promise<Response>;
  PUT: (request: Request) => Promise<Response>;
  DELETE: (request: Request) => Promise<Response>;
};

type Method = keyof WebAuthHandlers;

function notFound(): Response {
  return new Response(null, { status: 404 });
}

/**
 * Next.js App Router handlers for Better Auth.
 * Only allowlisted paths are forwarded; others → 404 (ADR-0006).
 * Apps import this — never `better-auth/next-js` directly.
 */
export function toWebAuthHandlers(facade: AuthFacade): WebAuthHandlers {
  const inner = toNextJsHandler(facade.auth) as WebAuthHandlers;

  const wrap = (method: Method) => {
    return async (request: Request): Promise<Response> => {
      const path = webAuthRelativePath(request.url);
      if (!isAllowedWebAuthPath(path)) return notFound();
      return inner[method](request);
    };
  };

  return {
    GET: wrap("GET"),
    POST: wrap("POST"),
    PATCH: wrap("PATCH"),
    PUT: wrap("PUT"),
    DELETE: wrap("DELETE"),
  };
}
