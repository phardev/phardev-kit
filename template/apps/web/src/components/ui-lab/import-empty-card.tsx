"use client";

import { Button } from "@repo/ui";
import { Upload } from "lucide-react";

export function ImportEmptyCard({ onPick }: { onPick: () => void }) {
  return (
    <>
      <ImportUploadIcon />
      <ImportEmptyCopy />
      <Button
        type="button"
        variant="secondary"
        data-testid="ui-lab-import-drop-pick"
        onClick={(event) => {
          event.stopPropagation();
          onPick();
        }}
      >
        Parcourir…
      </Button>
    </>
  );
}

function ImportUploadIcon() {
  return (
    <div
      aria-hidden
      className="flex size-16 items-center justify-center rounded-2xl bg-background-subtle"
    >
      <Upload className="size-8 text-foreground-muted" strokeWidth={1.75} />
    </div>
  );
}

function ImportEmptyCopy() {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-lg font-semibold text-foreground">Importer un fichier CSV</h3>
      <p className="text-sm text-foreground-muted">
        Déposez un fichier ici ou cliquez pour le choisir (sélection simulée, rien n&apos;est lu).
      </p>
    </div>
  );
}