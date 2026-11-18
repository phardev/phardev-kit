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
  useToast,
} from "@repo/ui";
import { Upload } from "lucide-react";
import { useState, type DragEvent } from "react";
import {
  IMPORT_CLEAN_ROWS,
  IMPORT_ERROR_ROWS,
  IMPORT_FILE_NAME,
  IMPORT_ROWS,
  type ImportRow,
} from "./fake-data.ts";
import { PrimaryAction, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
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
      <TableBody className="ui-stagger-children">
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

/** Whole zone is a drop target (fake drop = fake pick) and a click target. */
function ImportEmpty({ onPick }: { onPick: () => void }) {
  const [dragging, setDragging] = useState(false);

  function onDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }

  function onDragLeave(event: DragEvent<HTMLElement>) {
    // Ignore `dragleave` fired when moving between children of the zone.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    onPick();
  }

  return (
    <Card
      data-testid="ui-lab-import-drop"
      data-dragging={dragging ? "true" : undefined}
      onDragEnter={onDragOver}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={onPick}
      className="ui-crossfade flex cursor-pointer flex-col items-center gap-6 border-2 border-dashed border-border px-8 py-16 text-center shadow-none transition-colors hover:border-primary/40 hover:shadow-none data-[dragging=true]:border-primary data-[dragging=true]:bg-primary-subtle/40"
    >
      <div
        aria-hidden
        className="flex size-16 items-center justify-center rounded-2xl bg-background-subtle"
      >
        <Upload className="size-8 text-foreground-muted" strokeWidth={1.75} />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-foreground">Importer un fichier CSV</h3>
        <p className="text-sm text-foreground-muted">
          Déposez un fichier ici ou cliquez pour le choisir (sélection simulée, rien n&apos;est
          lu).
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        data-testid="ui-lab-import-drop-pick"
        onClick={(event) => {
          // Stop the click here so the zone's own onClick does not pick twice.
          event.stopPropagation();
          onPick();
        }}
      >
        Parcourir…
      </Button>
    </Card>
  );
}

function ImportLoading() {
  return (
    <div className="ui-crossfade flex flex-col gap-6" aria-busy="true" data-testid="ui-lab-import-loading">
      <ProgressBar label="Analyse du fichier" value={3} max={8} />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function ImportError({ onReset }: { onReset: () => void }) {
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

function ImportReady({ confirmed }: { confirmed: boolean }) {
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

/** Fake CSV import: drop zone → preview → confirm. No real upload / file read. */
export function ImportScreen({ state, onStateChange }: ScreenProps) {
  const { toast } = useToast();
  const title = "Import CSV";
  const [confirmed, setConfirmed] = useState(false);

  /** Optimistic: toast first, then move to the preview. */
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

  return (
    <ScreenFrame
      screen="import"
      title={title}
      primaryAction={
        state === "empty" ? (
          <PrimaryAction
            label="Choisir un fichier"
            tooltip="Choisir un fichier CSV"
            data-testid="ui-lab-import-pick"
            onClick={pickFile}
          />
        ) : state === "ready" ? (
          <PrimaryAction
            label="Confirmer l'import"
            tooltip="Confirmer l'import"
            disabled={confirmed}
            data-testid="ui-lab-import-confirm"
            onClick={confirmImport}
          />
        ) : null
      }
    >
      <ScreenTitle title={title} description="Aperçu des lignes avant confirmation." />
      {state === "empty" ? <ImportEmpty onPick={pickFile} /> : null}
      {state === "loading" ? <ImportLoading /> : null}
      {state === "error" ? <ImportError onReset={() => onStateChange?.("empty")} /> : null}
      {state === "ready" ? <ImportReady confirmed={confirmed} /> : null}
    </ScreenFrame>
  );
}
