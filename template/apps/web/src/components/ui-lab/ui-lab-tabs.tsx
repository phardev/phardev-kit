"use client";

import { Tabs, TabsContent } from "@repo/ui";
import type { ReactNode } from "react";
import { UiLabTabTriggers } from "./ui-lab-tab-triggers.tsx";

type LabTab = "components" | "screens";

export function UiLabTabs({
  labTab,
  setLabTab,
  components,
  screens,
}: {
  labTab: LabTab;
  setLabTab: (tab: LabTab) => void;
  components: ReactNode;
  screens: ReactNode;
}) {
  return (
    <Tabs value={labTab} onValueChange={(v) => setLabTab(v as LabTab)}>
      <UiLabTabTriggers />
      <TabsContent value="components" className="mt-8">
        {components}
      </TabsContent>
      <TabsContent value="screens" className="mt-8">
        {screens}
      </TabsContent>
    </Tabs>
  );
}