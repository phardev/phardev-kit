"use client";

import { Button, ProgressBar, Skeleton, StatusBanner } from "@repo/ui";
import {
  IMPORT_CLEAN_ROWS,
  IMPORT_ERROR_ROWS,
  IMPORT_FILE_NAME,
  IMPORT_ROWS,
} from "./fake-data.ts";
import { PreviewTable } from "./import-preview-table.tsx";

export function ImportLoading() {
  return (
    <div className="ui-crossfade flex flex-col gap-6" aria-busy="true" data-testid="ui-lab-import-loading">
      <ProgressBar label="Analyse du fichier" value={3} max={8} />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function ImportError({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col gap-6" data-testid="ui-lab-import-errors">
      <StatusBanner
        variant="destructive"
        title={`${IMPORT_ERROR_ROWS.length} lignes en erreur`}
        message={`${IMPORT_FILE_NAME} : corrigez le fichier puis réimportez-le (${IMPORT_ROWS.length} lignes analysées).`}
      />
      <PreviewTable rows={IMPORT_ROWS} label="Lignes analysées avec erreurs" />
      <div>
        <Button type="button" onClick={onReset} data-testid="ui-lab-import-retry">
          Choisir un autre fichier
        </Button>
      </div>
    </div>
  );
}

export function ImportReady({ confirmed }: { confirmed: boolean }) {
  return (
    <div className="ui-crossfade flex flex-col gap-6" data-testid="ui-lab-import-ready">
      {confirmed ? (
        <StatusBanner
          variant="success"
          title="Import confirmé"
          message={`${IMPORT_CLEAN_ROWS.length} lignes importées (démonstration).`}
        />
      ) : (
        <StatusBanner
          variant="info"
          message={`${IMPORT_FILE_NAME} : ${IMPORT_CLEAN_ROWS.length} lignes valides prêtes à être importées.`}
        />
      )}
      <PreviewTable rows={IMPORT_CLEAN_ROWS} label="Aperçu de l'import" />
    </div>
  );
}