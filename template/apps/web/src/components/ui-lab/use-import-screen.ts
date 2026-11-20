"use client";

import { useToast } from "@repo/ui";
import { useState } from "react";
import { IMPORT_CLEAN_ROWS, IMPORT_FILE_NAME } from "./fake-data.ts";
import type { ScreenProps } from "./screen-types.ts";

export function useImportScreen(onStateChange: ScreenProps["onStateChange"]) {
  const { toast } = useToast();
  const [confirmed, setConfirmed] = useState(false);

  function pickFile() {
    toast({ title: "Fichier chargé", description: IMPORT_FILE_NAME, variant: "success" });
    onStateChange?.("ready");
  }

  function confirmImport() {
    setConfirmed(true);
    toast({
      title: "Lignes importées",
      description: `${IMPORT_CLEAN_ROWS.length} lignes ajoutées`,
      variant: "success",
    });
  }

  return { confirmed, pickFile, confirmImport };
}