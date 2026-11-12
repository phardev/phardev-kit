import { toWebAuthHandlers } from "@repo/auth";
import { getAuth } from "../../../../server/auth.ts";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

function handle(method: Method) {
  return (request: Request) => toWebAuthHandlers(getAuth())[method](request);
}

export const GET = handle("GET");
export const POST = handle("POST");
export const PATCH = handle("PATCH");
export const PUT = handle("PUT");
export const DELETE = handle("DELETE");
