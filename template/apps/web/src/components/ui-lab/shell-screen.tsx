"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  useToast,
  type AppShellLayout,
} from "@repo/ui";
import { KPIS } from "./fake-data.ts";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

export type ShellScreenProps = ScreenProps & {
  /** Forces mobile / desktop chrome for lab preview (`auto` follows the viewport). */
  layout?: AppShellLayout;
};

function ShellContent({ state, onStateChange }: ScreenProps) {
  if (state === "loading") {
    return (
      <div className="grid gap-6 md:grid-cols-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (state === "empty") {
    return (
      <EmptyState
        title="Aucune section configurée"
        description="Ajoutez votre première section pour remplir la coquille."
        actionLabel="Ajouter une section"
        onAction={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "error") {
    return (
      <ScreenError
        message="Impossible de charger la coquille d'application."
        onRetry={() => onStateChange?.("ready")}
      />
    );
  }
  return (
    <div className="ui-crossfade grid gap-6 md:grid-cols-2">
      {KPIS.map((kpi) => (
        <Card key={kpi.id}>
          <CardHeader>
            <CardTitle>{kpi.label}</CardTitle>
            <CardDescription>{kpi.delta}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-lg font-semibold text-foreground">{kpi.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** AppShell alone with placeholder cards; `layout` forces mobile / desktop chrome. */
export function ShellScreen({ state, onStateChange, layout = "auto" }: ShellScreenProps) {
  const { toast } = useToast();
  const title = "Accueil";

  return (
    <ScreenFrame
      screen="shell"
      title={title}
      layout={layout}
      chromeLoading={state === "loading"}
      primaryAction={
        state === "ready" ? (
          <PrimaryAction
            label="Nouveau"
            tooltip="Créer un élément (⌘K : toutes les actions)"
            data-testid="ui-lab-shell-primary"
            onClick={() => toast({ title: "Élément créé", variant: "success" })}
          />
        ) : null
      }
    >
      {state === "loading" ? null : (
        <ScreenTitle
          title={title}
          description="Coquille d'application : rail latéral en bureau, barre du bas en mobile."
        />
      )}
      <ShellContent state={state} onStateChange={onStateChange} />
    </ScreenFrame>
  );
}
