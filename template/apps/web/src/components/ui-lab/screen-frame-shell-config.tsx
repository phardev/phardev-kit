import { Avatar, RAIL_LABEL_CLASS, cn, type AppShellNavItem } from "@repo/ui";
import { FileUp, FormInput, Gauge, House, List } from "lucide-react";
import type { ScreenId } from "./screen-types.ts";

const ICON = "size-5";

/** Fake nav (v1.1 tactile et aéré): 4 items in the bottom bar, the 5th in the overflow sheet. */
export const SHELL_ITEMS: AppShellNavItem[] = [
  { id: "accueil", label: "Accueil", href: "#accueil", icon: <House className={ICON} />, showInBottomBar: true },
  { id: "liste", label: "Liste", href: "#liste", icon: <List className={ICON} />, showInBottomBar: true },
  { id: "formulaire", label: "Formulaire", href: "#formulaire", icon: <FormInput className={ICON} />, showInBottomBar: true },
  { id: "import", label: "Import", href: "#import", icon: <FileUp className={ICON} />, showInBottomBar: true },
  { id: "pilotage", label: "Pilotage", href: "#pilotage", icon: <Gauge className={ICON} /> },
];

export const SCREEN_NAV: Record<ScreenId, string> = {
  shell: "accueil",
  list: "liste",
  form: "formulaire",
  import: "import",
  dashboard: "pilotage",
};

export const SHELL_BRAND_MARK = (
  <span
    aria-hidden
    className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-fg"
  >
    K
  </span>
);

export const SHELL_BRAND_LABEL = <span className="text-md font-semibold text-foreground">Kit</span>;

export const SHELL_RAIL_FOOTER = (
  <span className="flex items-center justify-center gap-0 whitespace-nowrap group-hover/rail:justify-start group-hover/rail:gap-3 group-focus-within/rail:justify-start group-focus-within/rail:gap-3">
    <Avatar name="Jeanne Martin" size="sm" />
    <span className={cn(RAIL_LABEL_CLASS, "text-sm text-foreground-muted")}>Jeanne Martin</span>
  </span>
);

export const DESKTOP_QUERY = "(min-width: 768px)";