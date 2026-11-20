import { z } from "zod";

export const formSchema = z.object({
  nom: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères"),
  email: z.email("Adresse e-mail invalide"),
  message: z.string().trim().min(10, "Le message doit contenir au moins 10 caractères"),
  service: z.string().min(1, "Choisissez un service"),
  echeance: z.string().min(1, "Indiquez une échéance"),
  priorite: z.string().min(1, "Choisissez une priorité"),
  conditions: z.boolean().refine((v) => v, "Vous devez accepter les conditions"),
  notifications: z.boolean(),
});

export type FormValues = z.infer<typeof formSchema>;
export type FieldErrors = Partial<Record<keyof FormValues, string>>;

export const FORM_ID = "ui-lab-form";

export const INITIAL: FormValues = {
  nom: "",
  email: "",
  message: "",
  service: "",
  echeance: "",
  priorite: "",
  conditions: false,
  notifications: false,
};

export const PRIORITES = [
  { value: "basse", label: "Basse" },
  { value: "normale", label: "Normale" },
  { value: "haute", label: "Haute" },
] as const;