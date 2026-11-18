export type ScreenId = "shell" | "list" | "form" | "import" | "dashboard";
export type ScreenState = "empty" | "loading" | "ready" | "error";

export const SCREEN_IDS: readonly ScreenId[] = [
  "shell",
  "list",
  "form",
  "import",
  "dashboard",
];
export const SCREEN_STATES: readonly ScreenState[] = [
  "empty",
  "loading",
  "ready",
  "error",
];

export const SCREEN_LABELS: Record<ScreenId, string> = {
  shell: "Coquille",
  list: "Liste",
  form: "Formulaire",
  import: "Import",
  dashboard: "Pilotage",
};

export const STATE_LABELS: Record<ScreenState, string> = {
  empty: "Vide",
  loading: "Chargement",
  ready: "Prêt",
  error: "Erreur",
};

/** Props shared by every reference screen. */
export type ScreenProps = {
  state: ScreenState;
  /** Lets one-button CTAs (start / retry) move the lab to another state. */
  onStateChange?: ((state: ScreenState) => void) | undefined;
};
