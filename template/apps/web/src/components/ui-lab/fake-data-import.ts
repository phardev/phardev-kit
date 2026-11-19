/** Fake import CSV rows — ui-lab only. */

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
  {
    ligne: 2,
    reference: "DOS-2001",
    libelle: "Contrat de maintenance",
    montant: "1 200,00 €",
  },
  {
    ligne: 3,
    reference: "DOS-2002",
    libelle: "Demande de remboursement",
    montant: "86,50 €",
  },
  {
    ligne: 4,
    reference: "",
    libelle: "Renouvellement d'abonnement",
    montant: "420,00 €",
    erreur: "Référence manquante",
  },
  {
    ligne: 5,
    reference: "DOS-2004",
    libelle: "Réclamation client",
    montant: "310,00 €",
  },
  {
    ligne: 6,
    reference: "DOS-2005",
    libelle: "Commande fournisseur",
    montant: "abc",
    erreur: "Montant invalide",
  },
  {
    ligne: 7,
    reference: "DOS-2006",
    libelle: "Avenant au contrat",
    montant: "950,00 €",
  },
  {
    ligne: 8,
    reference: "DOS-2007",
    libelle: "Audit interne",
    montant: "2 400,00 €",
  },
  {
    ligne: 9,
    reference: "DOS-2008",
    libelle: "Facture en litige",
    montant: "75,00 €",
  },
];

export const IMPORT_CLEAN_ROWS: ImportRow[] = IMPORT_ROWS.filter(
  (r) => !r.erreur,
);
export const IMPORT_ERROR_ROWS: ImportRow[] = IMPORT_ROWS.filter(
  (r) => r.erreur,
);
