"use client";

import { TabsList, TabsTrigger } from "@repo/ui";

export function UiLabTabTriggers() {
  return (
    <TabsList aria-label="Sections du laboratoire">
      <TabsTrigger value="components" data-testid="ui-lab-tab-components">
        Composants
      </TabsTrigger>
      <TabsTrigger value="screens" data-testid="ui-lab-tab-screens">
        Écrans de référence
      </TabsTrigger>
    </TabsList>
  );
}