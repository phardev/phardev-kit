/** Required one-button states (KIT-0021) — kept in .ts for kit unit tests. */
export const ONE_BUTTON_STATES = [
  "loading",
  "empty",
  "error",
  "success",
] as const;

export type OneButtonState = (typeof ONE_BUTTON_STATES)[number];

export const ONE_BUTTON_STATUS: Record<OneButtonState, string> = {
  loading: "Chargement…",
  empty: "Aucun élément",
  error: "Une erreur est survenue",
  success: "Terminé",
};
