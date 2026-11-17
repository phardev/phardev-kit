"use client";

import {
  AppShell,
  AppShellSkeleton,
  Avatar,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  type AppShellLayout,
} from "@repo/ui";
import { useState } from "react";
import { KPIS } from "./fake-data.ts";
import { SHELL_BRAND, SHELL_ITEMS, ScreenError, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

export type ShellScreenProps = ScreenProps & {
  /** Forces mobile / desktop chrome for lab preview (`auto` follows the viewport). */
  layout?: AppShellLayout;
};

function ShellContent({ state, onStateChange }: ScreenProps) {
  if (state === "loading") {
    return (
      <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-lg" />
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
    <div className="grid gap-4 md:grid-cols-2">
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
  const [path, setPath] = useState("#accueil");
  const title = "Accueil";

  return (
    <div
      data-testid="ui-lab-screen-shell"
      className="relative h-160 overflow-hidden rounded-lg border border-border"
    >
      {state === "loading" ? (
        <AppShellSkeleton layout={layout} positionMode="container">
          <ShellContent state={state} />
        </AppShellSkeleton>
      ) : (
        <AppShell
          items={SHELL_ITEMS}
          currentPath={path}
          onNavigate={setPath}
          brand={SHELL_BRAND}
          mobileTitle={title}
          layout={layout}
          positionMode="container"
          headerEnd={<Avatar name="Jeanne Martin" size="sm" />}
        >
          <ScreenTitle
            title={title}
            description="Coquille d'application : rail latéral en bureau, barre du bas en mobile."
          />
          <ShellContent state={state} onStateChange={onStateChange} />
        </AppShell>
      )}
    </div>
  );
}
