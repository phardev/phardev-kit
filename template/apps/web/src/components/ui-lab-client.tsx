"use client";

import { ToastProvider } from "@repo/ui";
import { useEffect, useState } from "react";
import { ReferenceScreens } from "./ui-lab/reference-screens.tsx";
import { UiLabSections } from "./ui-lab/ui-lab-sections.tsx";
import { UiLabTabs } from "./ui-lab/ui-lab-tabs.tsx";
import { UiLabThemeBlocks } from "./ui-lab/ui-lab-theme-blocks.tsx";

type LabTab = "components" | "screens";

declare global {
  interface Window {
    __uiLabSetTab?: (tab: LabTab) => void;
  }
}

function UiLabComponentsPanel() {
  return (
    <div className="flex flex-col gap-12" data-testid="ui-lab-components">
      <UiLabThemeBlocks />
      <UiLabSections />
    </div>
  );
}

export function UiLabClient() {
  const [labTab, setLabTab] = useState<LabTab>("components");

  useEffect(() => {
    window.__uiLabSetTab = setLabTab;
    return () => {
      delete window.__uiLabSetTab;
    };
  }, []);

  return (
    <ToastProvider>
      <div className="flex flex-col gap-8 p-6 md:p-10">
        <UiLabTabs
          labTab={labTab}
          setLabTab={setLabTab}
          components={<UiLabComponentsPanel />}
          screens={<ReferenceScreens />}
        />
      </div>
    </ToastProvider>
  );
}