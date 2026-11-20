"use client";

import { ImportConfirmAction } from "./import-confirm-action.tsx";
import { ImportPickAction } from "./import-pick-action.tsx";
import type { ScreenProps } from "./screen-types.ts";

export function ImportPrimaryAction({
  state,
  confirmed,
  pickFile,
  confirmImport,
}: {
  state: ScreenProps["state"];
  confirmed: boolean;
  pickFile: () => void;
  confirmImport: () => void;
}) {
  if (state === "empty") return <ImportPickAction pickFile={pickFile} />;
  if (state === "ready") return <ImportConfirmAction confirmed={confirmed} confirmImport={confirmImport} />;
  return null;
}