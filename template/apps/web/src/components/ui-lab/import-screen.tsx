"use client";

import { ImportEmpty } from "./import-empty.tsx";
import { ImportPrimaryAction } from "./import-primary-action.tsx";
import { ImportError, ImportLoading, ImportReady } from "./import-panels.tsx";
import { ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import { useImportScreen } from "./use-import-screen.ts";
import type { ScreenProps } from "./screen-types.ts";

function ImportBody({
  state,
  confirmed,
  onStateChange,
  onPick,
}: {
  state: ScreenProps["state"];
  confirmed: boolean;
  onStateChange: ScreenProps["onStateChange"];
  onPick: () => void;
}) {
  if (state === "empty") return <ImportEmpty onPick={onPick} />;
  if (state === "loading") return <ImportLoading />;
  if (state === "error") return <ImportError onReset={() => onStateChange?.("empty")} />;
  if (state === "ready") return <ImportReady confirmed={confirmed} />;
  return null;
}

/** Fake CSV import: drop zone → preview → confirm. No real upload / file read. */
export function ImportScreen({ state, onStateChange }: ScreenProps) {
  const title = "Import CSV";
  const actions = useImportScreen(onStateChange);

  const primary =
    state === "empty" || state === "ready" ? (
      <ImportPrimaryAction
        state={state}
        confirmed={actions.confirmed}
        pickFile={actions.pickFile}
        confirmImport={actions.confirmImport}
      />
    ) : null;

  return (
    <ScreenFrame screen="import" title={title} primaryAction={primary}>
      <ScreenTitle title={title} description="Aperçu des lignes avant confirmation." />
      <ImportBody
        state={state}
        confirmed={actions.confirmed}
        onStateChange={onStateChange}
        onPick={actions.pickFile}
      />
    </ScreenFrame>
  );
}