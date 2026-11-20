import type { DossierRow } from "./fake-data.ts";

export function buildNewDossier(n: number): DossierRow {
  return {
    id: `new-${n}`,
    reference: `DOS-${String(2000 + n)}`,
    libelle: "Nouveau dossier",
    statut: "ouvert",
    responsable: "Jeanne Martin",
    date: "2026-12-31",
    montant: 0,
  };
}