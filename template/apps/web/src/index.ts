import { createCore } from "@repo/core";

/** Porte d'entrée web (Next.js au Lot 4+) — stub jusqu'aux apps réelles. */
export const webReady = typeof createCore === "function";
