/** Fake KPI / services / format — ui-lab only. */

export type Kpi = {
  id: string;
  label: string;
  value: string;
  delta: string;
  tone: "success" | "warning" | "destructive" | "info";
};

export const KPIS: Kpi[] = [
  {
    id: "ouverts",
    label: "Dossiers ouverts",
    value: "128",
    delta: "+12 cette semaine",
    tone: "info",
  },
  {
    id: "traites",
    label: "Traités ce mois",
    value: "342",
    delta: "+8 %",
    tone: "success",
  },
  {
    id: "retard",
    label: "En retard",
    value: "17",
    delta: "+3 depuis hier",
    tone: "warning",
  },
  {
    id: "litiges",
    label: "Litiges",
    value: "4",
    delta: "-2 cette semaine",
    tone: "destructive",
  },
];

export const SERVICES = [
  { value: "comptabilite", label: "Comptabilité" },
  { value: "juridique", label: "Juridique" },
  { value: "achats", label: "Achats" },
  { value: "support", label: "Support client" },
  { value: "direction", label: "Direction" },
];

export function formatEuro(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(value);
}
