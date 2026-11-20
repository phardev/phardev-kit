"use client";

import { type AppShellLayout } from "@repo/ui";
import { ShellContent } from "./shell-content.tsx";
import { ShellPrimaryAction } from "./shell-primary-action.tsx";
import { ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

type ShellScreenProps = ScreenProps & {
  layout?: AppShellLayout;
};

/** AppShell alone with placeholder cards; `layout` forces mobile / desktop chrome. */
export function ShellScreen({ state, onStateChange, layout = "auto" }: ShellScreenProps) {
  const title = "Accueil";
  const primary = state === "ready" ? <ShellPrimaryAction /> : null;

  return (
    <ScreenFrame screen="shell" title={title} layout={layout} chromeLoading={state === "loading"} primaryAction={primary}>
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