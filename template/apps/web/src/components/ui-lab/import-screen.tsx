"use client";

import {
  Badge,
  Button,
  Card,
  ProgressBar,
  Skeleton,
  StatusBanner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui";
import { Upload } from "lucide-react";
import { useState } from "react";
import {
  IMPORT_CLEAN_ROWS,
  IMPORT_ERROR_ROWS,
  IMPORT_FILE_NAME,
  IMPORT_ROWS,
  type ImportRow,
} from "./fake-data.ts";
import { ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

function PreviewTable({ rows, label }: { rows: ImportRow[]; label: string }) {
  return (
    <Table aria-label={label} data-testid="ui-lab-import-preview">
      <TableHeader>
        <TableRow>
          <TableHead>Ligne</TableHead>
          <TableHead>Référence</TableHead>
          <TableHead>Libellé</TableHead>
          <TableHead className="text-right">Montant</TableHead>
          <TableHead>Contrôle</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.ligne}
            data-testid={row.erreur ? "ui-lab-import-row-error" : "ui-lab-import-row"}
            className={row.erreur ? "bg-destructive-muted hover:bg-destructive-muted" : undefined}
          >
            <TableCell className="font-mono">{row.ligne}</TableCell>
            <TableCell className="font-mono">{row.reference || "—"}</TableCell>
            <TableCell>{row.libelle}</TableCell>
            <TableCell className="text-right font-mono">{row.montant}</TableCell>
            <TableCell>
              {row.erreur ? (
                <Badge variant="destructive" dot>
                  {row.erreur}
                </Badge>
              ) : (
                <Badge variant="success" dot>
                  Valide
                </Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ImportEmpty({ onPick }: { onPick: () => void }) {
  return (
    <Card
      data-testid="ui-lab-import-drop"
      className="flex flex-col items-center gap-4 border-2 border-dashed px-6 py-12 text-center shadow-none"
    >
      <div
        aria-hidden
        className="flex size-16 items-center justify-center rounded-lg bg-background-subtle"
      >
        <Upload className="size-8 text-foreground-muted" strokeWidth={1.75} />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-foreground">Importer un fichier CSV</h3>
        <p className="text-sm text-foreground-muted">
          Déposez un fichier ici ou choisissez-le (sélection simulée, rien n&apos;est lu).
        </p>
      </div>
      <Button type="button" onClick={onPick} data-testid="ui-lab-import-pick">
        Choisir un fichier
      </Button>
    </Card>
  );
}

function ImportLoading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" data-testid="ui-lab-import-loading">
      <ProgressBar label="Analyse du fichier" value={3} max={8} />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function ImportError({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col gap-4" data-testid="ui-lab-import-errors">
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

function ImportReady() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div className="flex flex-col gap-4" data-testid="ui-lab-import-ready">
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
      <div>
        <Button
          type="button"
          disabled={confirmed}
          onClick={() => setConfirmed(true)}
          data-testid="ui-lab-import-confirm"
        >
          Confirmer l&apos;import
        </Button>
      </div>
    </div>
  );
}

/** Fake CSV import: drop zone → preview → confirm. No real upload / file read. */
export function ImportScreen({ state, onStateChange }: ScreenProps) {
  const title = "Import CSV";
  return (
    <ScreenFrame screen="import" title={title}>
      <ScreenTitle title={title} description="Aperçu des lignes avant confirmation." />
      {state === "empty" ? <ImportEmpty onPick={() => onStateChange?.("ready")} /> : null}
      {state === "loading" ? <ImportLoading /> : null}
      {state === "error" ? <ImportError onReset={() => onStateChange?.("empty")} /> : null}
      {state === "ready" ? <ImportReady /> : null}
    </ScreenFrame>
  );
}
