"use client";

import { CommandPalette } from "@repo/ui";
import { ReferenceScreenStage } from "./reference-screen-stage.tsx";
import { ReferenceScreensToolbar } from "./reference-screens-toolbar.tsx";
import { useCommandPaletteShortcut } from "./use-command-palette-shortcut.ts";
import { useReferenceScreens } from "./use-reference-screens.ts";

/** Toolbar + active reference screen (fake data, no network). */
export function ReferenceScreens() {
  const lab = useReferenceScreens();
  const togglePalette = () => lab.setPaletteOpen((open) => !open);
  useCommandPaletteShortcut(togglePalette);

  return (
    <div className="flex flex-col gap-8" data-testid="ui-lab-screens">
      <ReferenceScreensToolbar
        screen={lab.screen}
        changeScreen={lab.changeScreen}
        state={lab.state}
        changeState={lab.changeState}
        shellLayout={lab.shellLayout}
        setShellLayout={lab.setShellLayout}
        onOpenPalette={() => lab.setPaletteOpen(true)}
      />
      <ReferenceScreenStage
        screen={lab.screen}
        state={lab.state}
        remountKey={`${lab.screen}-${lab.state}`}
        onStateChange={lab.changeState}
        shellLayout={lab.shellLayout}
      />
      <CommandPalette open={lab.paletteOpen} onOpenChange={lab.setPaletteOpen} commands={lab.commands} />
    </div>
  );
}