import { createCore } from "@repo/core";

/** Porte d'entrée API (Hono au Lot 4+) — stub jusqu'aux apps réelles. */
export const apiReady = typeof createCore === "function";
