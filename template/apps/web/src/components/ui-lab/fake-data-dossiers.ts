/** Fake dossiers — ui-lab only. */

export type DossierStatus = "ouvert" | "en_cours" | "clos";

export type DossierRow = {
  id: string;
  reference: string;
  libelle: string;
  statut: DossierStatus;
  responsable: string;
  /** ISO YYYY-MM-DD. */
  date: string;
  montant: number;
};

export const STATUS_LABELS: Record<DossierStatus, string> = {
  ouvert: "Ouvert",
  en_cours: "En cours",
  clos: "Clos",
};

export const STATUS_BADGE: Record<
  DossierStatus,
  "info" | "warning" | "success"
> = {
  ouvert: "info",
  en_cours: "warning",
  clos: "success",
};

const LIBELLES = [
  "Contrat de maintenance",
  "Demande de remboursement",
  "Renouvellement d'abonnement",
  "Réclamation client",
  "Commande fournisseur",
  "Avenant au contrat",
  "Audit interne",
  "Facture en litige",
];
const RESPONSABLES = [
  "Jeanne Martin",
  "Paul Durand",
  "Camille Petit",
  "Louis Bernard",
];
const STATUTS: DossierStatus[] = ["ouvert", "en_cours", "clos"];

export const DOSSIERS: DossierRow[] = Array.from({ length: 23 }, (_, i) => {
  const day = String((i * 5) % 28 + 1).padStart(2, "0");
  const month = String((i % 6) + 1).padStart(2, "0");
  return {
    id: `d-${i + 1}`,
    reference: `DOS-${String(1001 + i)}`,
    libelle: LIBELLES[i % LIBELLES.length] ?? "Dossier",
    statut: STATUTS[(i * 7) % 3] ?? "ouvert",
    responsable: RESPONSABLES[i % RESPONSABLES.length] ?? "—",
    date: `2026-${month}-${day}`,
    montant: 120 + ((i * 377) % 4800),
  };
});
