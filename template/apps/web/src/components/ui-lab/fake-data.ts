/** Fake data only — generic métier (dossiers, lignes, import CSV). */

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

export const STATUS_BADGE: Record<DossierStatus, "info" | "warning" | "success"> = {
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
const RESPONSABLES = ["Jeanne Martin", "Paul Durand", "Camille Petit", "Louis Bernard"];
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

export type Kpi = {
  id: string;
  label: string;
  value: string;
  delta: string;
  tone: "success" | "warning" | "destructive" | "info";
};

export const KPIS: Kpi[] = [
  { id: "ouverts", label: "Dossiers ouverts", value: "128", delta: "+12 cette semaine", tone: "info" },
  { id: "traites", label: "Traités ce mois", value: "342", delta: "+8 %", tone: "success" },
  { id: "retard", label: "En retard", value: "17", delta: "+3 depuis hier", tone: "warning" },
  { id: "litiges", label: "Litiges", value: "4", delta: "-2 cette semaine", tone: "destructive" },
];

export type ImportRow = {
  ligne: number;
  reference: string;
  libelle: string;
  montant: string;
  /** Present when the line fails validation. */
  erreur?: string;
};

export const IMPORT_FILE_NAME = "dossiers-2026.csv";

export const IMPORT_ROWS: ImportRow[] = [
  { ligne: 2, reference: "DOS-2001", libelle: "Contrat de maintenance", montant: "1 200,00 €" },
  { ligne: 3, reference: "DOS-2002", libelle: "Demande de remboursement", montant: "86,50 €" },
  { ligne: 4, reference: "", libelle: "Renouvellement d'abonnement", montant: "420,00 €", erreur: "Référence manquante" },
  { ligne: 5, reference: "DOS-2004", libelle: "Réclamation client", montant: "310,00 €" },
  { ligne: 6, reference: "DOS-2005", libelle: "Commande fournisseur", montant: "abc", erreur: "Montant invalide" },
  { ligne: 7, reference: "DOS-2006", libelle: "Avenant au contrat", montant: "950,00 €" },
  { ligne: 8, reference: "DOS-2007", libelle: "Audit interne", montant: "2 400,00 €" },
  { ligne: 9, reference: "DOS-2008", libelle: "Facture en litige", montant: "75,00 €" },
];

export const IMPORT_CLEAN_ROWS: ImportRow[] = IMPORT_ROWS.filter((r) => !r.erreur);
export const IMPORT_ERROR_ROWS: ImportRow[] = IMPORT_ROWS.filter((r) => r.erreur);

export const SERVICES = [
  { value: "comptabilite", label: "Comptabilité" },
  { value: "juridique", label: "Juridique" },
  { value: "achats", label: "Achats" },
  { value: "support", label: "Support client" },
  { value: "direction", label: "Direction" },
];

export function formatEuro(value: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
}
