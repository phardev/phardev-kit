"use client";

import { PrimaryAction } from "./screen-frame.tsx";

export function ImportPickAction({ pickFile }: { pickFile: () => void }) {
  return (
    <PrimaryAction
      label="Choisir un fichier"
      tooltip="Choisir un fichier CSV"
      data-testid="ui-lab-import-pick"
      onClick={pickFile}
    />
  );
}