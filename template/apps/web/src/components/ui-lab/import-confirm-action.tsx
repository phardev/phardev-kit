"use client";

import { PrimaryAction } from "./screen-frame.tsx";

export function ImportConfirmAction({
  confirmed,
  confirmImport,
}: {
  confirmed: boolean;
  confirmImport: () => void;
}) {
  return (
    <PrimaryAction
      label="Confirmer l'import"
      tooltip="Confirmer l'import"
      disabled={confirmed}
      data-testid="ui-lab-import-confirm"
      onClick={confirmImport}
    />
  );
}