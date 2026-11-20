"use client";

import { EmptyState, Skeleton } from "@repo/ui";
import { FormReady } from "./form-ready.tsx";
import { FORM_ID } from "./form-schema.ts";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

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

function FormBody({ state, onStateChange }: ScreenProps) {
  if (state === "loading") return <FormLoading />;
  if (state === "empty") {
    return (
      <EmptyState
        title="Aucun brouillon"
        description="Commencez un nouveau dossier pour afficher le formulaire."
        actionLabel="Commencer un dossier"
        onAction={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "error") {
    return (
      <ScreenError
        message="Le formulaire n'a pas pu être chargé."
        onRetry={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "ready") return <FormReady />;
  return null;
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
      <FormBody state={state} onStateChange={onStateChange} />
    </ScreenFrame>
  );
}