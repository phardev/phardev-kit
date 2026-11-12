import { createCore } from "@repo/core";

/** Porte d'entrée worker — stub jusqu'aux apps réelles. */
export const workerReady = typeof createCore === "function";
