import type { CommandPaletteItem } from "@repo/ui";
import {
  SCREEN_IDS,
  SCREEN_LABELS,
  SCREEN_STATES,
  STATE_LABELS,
  type ScreenId,
  type ScreenState,
} from "./screen-types.ts";

export function buildReferenceCommands(
  changeScreen: (id: ScreenId) => void,
  changeState: (state: ScreenState) => void,
  toastSuccess: (title: string) => void,
): CommandPaletteItem[] {
  return [
    ...SCREEN_IDS.map((id) => ({
      id: `screen-${id}`,
      label: `Aller à : ${SCREEN_LABELS[id]}`,
      onSelect: () => changeScreen(id),
    })),
    ...SCREEN_STATES.map((s) => ({
      id: `state-${s}`,
      label: `État : ${STATE_LABELS[s]}`,
      onSelect: () => changeState(s),
    })),
    {
      id: "new-dossier",
      label: "Nouveau dossier",
      onSelect: () => toastSuccess("Dossier créé"),
    },
    {
      id: "export",
      label: "Exporter les indicateurs",
      onSelect: () => toastSuccess("Export prêt"),
    },
  ];
}