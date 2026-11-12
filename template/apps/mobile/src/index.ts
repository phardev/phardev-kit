import { createCore } from "@repo/core";

/** Porte d'entrée mobile (Expo au Lot 4+) — stub jusqu'aux apps réelles. */
export const mobileReady = typeof createCore === "function";
