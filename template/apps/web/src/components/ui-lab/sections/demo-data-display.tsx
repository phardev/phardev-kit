"use client";

import { Skeleton, Spinner, Tabs, TabsContent, TabsList, TabsTrigger, defaultTheme } from "@repo/ui";
import { LabSection } from "../lab-section.tsx";
import { ToastDemo } from "../toast-demo.tsx";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";
import { DemoBadgesChips } from "./demo-badges-chips.tsx";
import { DemoCardsBanners } from "./demo-cards-banners.tsx";
import { DemoEmptyOneButton } from "./demo-empty-one-button.tsx";
import { DemoTableDensities } from "./demo-table-densities.tsx";

export function DemoDataDisplay({ demo }: { demo: UiLabDemoState }) {
  return (
    <>
      <LabSection title="Tableau">
        <DemoTableDensities />
      </LabSection>
      <LabSection title="Badges, filtres, avatar">
        <DemoBadgesChips demo={demo} />
      </LabSection>
      <LabSection title="Cartes, bannières, progression">
        <DemoCardsBanners />
      </LabSection>
      <LabSection title="EmptyState (one-button)">
        <DemoEmptyOneButton demo={demo} />
      </LabSection>
      <LabSection title="Toast">
        <ToastDemo />
      </LabSection>
      <LabSection title="Onglets">
        <DemoTabsSample />
      </LabSection>
      <LabSection title="Chargement">
        <DemoLoadingSkeletons />
      </LabSection>
      <p className="text-sm text-foreground-muted" data-testid="ui-lab-token-default">
        Tokens default primary={defaultTheme.color.primary}
      </p>
    </>
  );
}

function DemoTabsSample() {
  return (
    <Tabs defaultValue="un" className="max-w-md">
      <TabsList>
        <TabsTrigger value="un">Un</TabsTrigger>
        <TabsTrigger value="deux">Deux</TabsTrigger>
      </TabsList>
      <TabsContent value="un">
        <p className="text-sm text-foreground">Contenu du premier onglet.</p>
      </TabsContent>
      <TabsContent value="deux">
        <p className="text-sm text-foreground">Contenu du second onglet.</p>
      </TabsContent>
    </Tabs>
  );
}

function DemoLoadingSkeletons() {
  return (
    <div className="flex max-w-md items-center gap-6">
      <Spinner />
      <Skeleton className="h-4 w-48" />
      <Skeleton className="size-10 rounded-full" />
    </div>
  );
}