"use client";

import { exampleTheme, themeToTokenStyle } from "@repo/ui";
import { ThemeWitnesses } from "./theme-witnesses.tsx";

export function UiLabThemeBlocks() {
  return (
    <>
      <section className="flex flex-col gap-4 rounded-2xl bg-background p-6 text-foreground">
        <h2 className="text-md font-semibold text-foreground">Thème default</h2>
        <ThemeWitnesses themeName="default" />
      </section>

      <section
        className="flex flex-col gap-4 rounded-2xl bg-background p-6 text-foreground"
        style={themeToTokenStyle(exampleTheme)}
        data-testid="ui-lab-example-scope"
      >
        <h2 className="text-md font-semibold text-foreground">Thème example</h2>
        <ThemeWitnesses themeName="example" />
      </section>
    </>
  );
}