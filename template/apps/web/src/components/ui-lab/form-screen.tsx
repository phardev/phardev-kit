"use client";

import {
  Checkbox,
  Combobox,
  DatePickerField,
  EmptyState,
  FormFieldError,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StatusBanner,
  Switch,
  Textarea,
  useToast,
} from "@repo/ui";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { z } from "zod";
import { SERVICES } from "./fake-data.ts";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

const formSchema = z.object({
  nom: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères"),
  email: z.email("Adresse e-mail invalide"),
  message: z.string().trim().min(10, "Le message doit contenir au moins 10 caractères"),
  service: z.string().min(1, "Choisissez un service"),
  echeance: z.string().min(1, "Indiquez une échéance"),
  priorite: z.string().min(1, "Choisissez une priorité"),
  conditions: z.boolean().refine((v) => v, "Vous devez accepter les conditions"),
  notifications: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;
type FieldErrors = Partial<Record<keyof FormValues, string>>;

const INITIAL: FormValues = {
  nom: "",
  email: "",
  message: "",
  service: "",
  echeance: "",
  priorite: "",
  conditions: false,
  notifications: false,
};

/** The submit button lives in the screen's primary action slot (`form` attribute). */
const FORM_ID = "ui-lab-form";

const PRIORITES = [
  { value: "basse", label: "Basse" },
  { value: "normale", label: "Normale" },
  { value: "haute", label: "Haute" },
];

function FormLoading() {
  return (
    <div className="ui-crossfade grid max-w-xl gap-6" aria-busy="true" data-testid="ui-lab-form-loading">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ))}
      <Skeleton className="h-12 w-40 rounded-full" />
    </div>
  );
}

function FormReady() {
  const { toast } = useToast();
  const [values, setValues] = useState<FormValues>(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setSubmitted(false);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = formSchema.safeParse(values);
    if (result.success) {
      setErrors({});
      setSubmitted(true);
      // Optimistic: confirm right away, nothing is sent (demo).
      toast({ title: "Dossier créé", description: "Enregistrement en cours…", variant: "success" });
      return;
    }
    const next: FieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof FormValues | undefined;
      if (key && !next[key]) next[key] = issue.message;
    }
    setErrors(next);
    setSubmitted(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  }

  return (
    <form
      id={FORM_ID}
      noValidate
      onSubmit={onSubmit}
      onKeyDown={onKeyDown}
      data-testid="ui-lab-form"
      aria-label="Nouveau dossier"
      className="ui-crossfade grid max-w-xl gap-6"
    >
      {submitted ? (
        <StatusBanner
          variant="success"
          title="Dossier enregistré"
          message="Les données saisies sont valides (démonstration, rien n'est envoyé)."
        />
      ) : null}

      <Input
        label="Nom"
        name="nom"
        autoComplete="name"
        placeholder="Jeanne Martin"
        value={values.nom}
        error={errors.nom}
        onChange={(e) => set("nom", e.target.value)}
      />
      <Input
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="jeanne@exemple.fr"
        value={values.email}
        error={errors.email}
        onChange={(e) => set("email", e.target.value)}
      />
      <Textarea
        label="Message"
        name="message"
        placeholder="Décrivez le dossier…"
        value={values.message}
        error={errors.message}
        onChange={(e) => set("message", e.target.value)}
      />
      <Combobox
        label="Service"
        placeholder="Choisir un service"
        options={SERVICES}
        value={values.service}
        error={errors.service}
        onChange={(v) => set("service", v)}
      />
      <div className="flex flex-col gap-1.5">
        <DatePickerField
          label="Échéance"
          value={values.echeance}
          onChange={(v) => set("echeance", v)}
        />
        <FormFieldError id="form-echeance-error" message={errors.echeance} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="form-priorite">Priorité</Label>
        <Select value={values.priorite} onValueChange={(v) => set("priorite", v)}>
          <SelectTrigger
            id="form-priorite"
            aria-invalid={errors.priorite ? true : undefined}
            aria-describedby={errors.priorite ? "form-priorite-error" : undefined}
            data-testid="ui-lab-form-priorite"
          >
            <SelectValue placeholder="Choisir une priorité" />
          </SelectTrigger>
          <SelectContent>
            {PRIORITES.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FormFieldError id="form-priorite-error" message={errors.priorite} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Checkbox
          id="form-conditions"
          label="J'accepte les conditions de traitement"
          checked={values.conditions}
          aria-invalid={errors.conditions ? true : undefined}
          aria-describedby={errors.conditions ? "form-conditions-error" : undefined}
          onCheckedChange={(v) => set("conditions", v === true)}
        />
        <FormFieldError id="form-conditions-error" message={errors.conditions} />
      </div>
      <Switch
        label="Recevoir les notifications"
        checked={values.notifications}
        onCheckedChange={(v) => set("notifications", v)}
      />
    </form>
  );
}

/** Complete form validated with zod on submit (labels associated, natural tab order). */
export function FormScreen({ state, onStateChange }: ScreenProps) {
  const title = "Nouveau dossier";
  return (
    <ScreenFrame
      screen="form"
      title={title}
      primaryAction={
        state === "ready" ? (
          <PrimaryAction
            type="submit"
            form={FORM_ID}
            label="Enregistrer le dossier"
            tooltip="Enregistrer (⌘↵)"
            data-testid="ui-lab-form-submit"
          />
        ) : null
      }
    >
      <ScreenTitle title={title} description="Formulaire complet, validation à l'envoi." />
      {state === "loading" ? <FormLoading /> : null}
      {state === "empty" ? (
        <EmptyState
          title="Aucun brouillon"
          description="Commencez un nouveau dossier pour afficher le formulaire."
          actionLabel="Commencer un dossier"
          onAction={() => onStateChange?.("ready")}
        />
      ) : null}
      {state === "error" ? (
        <ScreenError
          message="Le formulaire n'a pas pu être chargé."
          onRetry={() => onStateChange?.("ready")}
        />
      ) : null}
      {state === "ready" ? <FormReady /> : null}
    </ScreenFrame>
  );
}
