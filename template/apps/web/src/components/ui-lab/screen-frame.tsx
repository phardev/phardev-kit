"use client";

import {
  AppShell,
  Avatar,
  Button,
  StatusBanner,
  cn,
  type AppShellLayout,
  type AppShellNavItem,
} from "@repo/ui";
import {
  FileUp,
  FormInput,
  Gauge,
  House,
  List,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { ScreenId } from "./screen-types.ts";

const ICON = "size-5";

/** Fake nav (Comptoir density): 4 items in the bottom bar, the 5th in the overflow sheet. */
export const SHELL_ITEMS: AppShellNavItem[] = [
  { id: "accueil", label: "Accueil", href: "#accueil", icon: <House className={ICON} />, showInBottomBar: true },
  { id: "liste", label: "Liste", href: "#liste", icon: <List className={ICON} />, showInBottomBar: true },
  { id: "formulaire", label: "Formulaire", href: "#formulaire", icon: <FormInput className={ICON} />, showInBottomBar: true },
  { id: "import", label: "Import", href: "#import", icon: <FileUp className={ICON} />, showInBottomBar: true },
  { id: "pilotage", label: "Pilotage", href: "#pilotage", icon: <Gauge className={ICON} /> },
];

const SCREEN_NAV: Record<ScreenId, string> = {
  shell: "accueil",
  list: "liste",
  form: "formulaire",
  import: "import",
  dashboard: "pilotage",
};

export const SHELL_BRAND = (
  <span className="flex items-center gap-3">
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-fg"
    >
      K
    </span>
    <span className="text-md font-semibold text-foreground">Kit</span>
  </span>
);

export type ScreenFrameProps = {
  screen: ScreenId;
  /** Content title (also the mobile header title). */
  title: string;
  layout?: AppShellLayout;
  children: ReactNode;
};

/**
 * Framed AppShell demo: chrome is absolute inside a relative box so it never covers the page.
 * Nav is local state (hash hrefs, no routing).
 */
export function ScreenFrame({ screen, title, layout = "auto", children }: ScreenFrameProps) {
  const [path, setPath] = useState(`#${SCREEN_NAV[screen]}`);

  return (
    <div
      data-testid={`ui-lab-screen-${screen}`}
      className="relative h-160 overflow-hidden rounded-lg border border-border"
    >
      <AppShell
        items={SHELL_ITEMS}
        currentPath={path}
        onNavigate={setPath}
        brand={SHELL_BRAND}
        mobileTitle={title}
        layout={layout}
        positionMode="container"
        headerEnd={<Avatar name="Jeanne Martin" size="sm" />}
        railFooter={
          <span className="flex items-center gap-3 px-1 whitespace-nowrap">
            <Avatar name="Jeanne Martin" size="sm" />
            <span className="truncate text-sm text-foreground-muted">Jeanne Martin</span>
          </span>
        }
      >
        {children}
      </AppShell>
    </div>
  );
}

export function ScreenTitle({
  title,
  description,
  className,
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-col gap-1", className)}>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description ? <p className="text-sm text-foreground-muted">{description}</p> : null}
    </div>
  );
}

/** Error block: destructive banner + a single retry button (one-button). */
export function ScreenError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: (() => void) | undefined;
}) {
  return (
    <div className="flex flex-col items-start gap-4" data-testid="ui-lab-error">
      <StatusBanner
        variant="destructive"
        title="Une erreur est survenue"
        message={message}
        className="w-full"
      />
      <Button type="button" onClick={onRetry} data-testid="ui-lab-retry">
        Réessayer
      </Button>
    </div>
  );
}
