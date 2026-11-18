"use client";

import {
  AppShell,
  AppShellSkeleton,
  Avatar,
  Button,
  RAIL_LABEL_CLASS,
  StatusBanner,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
  type AppShellLayout,
  type AppShellNavItem,
  type ButtonProps,
} from "@repo/ui";
import {
  FileUp,
  FormInput,
  Gauge,
  House,
  List,
} from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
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

const SCREEN_NAV: Record<ScreenId, string> = {
  shell: "accueil",
  list: "liste",
  form: "formulaire",
  import: "import",
  dashboard: "pilotage",
};

/** Rail brand: the mark is always visible, the label is clipped while the rail is collapsed. */
export const SHELL_BRAND_MARK = (
  <span
    aria-hidden
    className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-fg"
  >
    K
  </span>
);
export const SHELL_BRAND_LABEL = <span className="text-md font-semibold text-foreground">Kit</span>;

/** Rail footer (avatar always visible, name clipped while collapsed). */
export const SHELL_RAIL_FOOTER = (
  <span className="flex items-center justify-center gap-0 whitespace-nowrap group-hover/rail:justify-start group-hover/rail:gap-3 group-focus-within/rail:justify-start group-focus-within/rail:gap-3">
    <Avatar name="Jeanne Martin" size="sm" />
    <span className={cn(RAIL_LABEL_CLASS, "text-sm text-foreground-muted")}>Jeanne Martin</span>
  </span>
);

const DESKTOP_QUERY = "(min-width: 768px)";

function subscribeDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** `md+` viewport. Server snapshot assumes desktop (corrected right after hydration). */
function useIsDesktopViewport(): boolean {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}

export type PrimaryActionProps = Omit<ButtonProps, "children" | "size"> & {
  label: ReactNode;
  /** Tooltip text (action name + shortcut hint). */
  tooltip?: string | undefined;
  /** `touch` = full-width mobile bar. */
  size?: ButtonProps["size"];
};

/** The single primary button of a screen (same slot on every screen). */
export function PrimaryAction({ label, tooltip, size = "sm", ...buttonProps }: PrimaryActionProps) {
  const button = (
    <Button type="button" size={size} {...buttonProps}>
      {label}
    </Button>
  );
  if (!tooltip) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="bottom">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export type ScreenFrameProps = {
  screen: ScreenId;
  /** Content title (also the mobile header title). */
  title: string;
  layout?: AppShellLayout;
  /**
   * The screen's one primary action. Desktop: right of the header, before the avatar.
   * Mobile: sticky bar just above the bottom navigation. Rendered once (never both).
   * Pass `<PrimaryAction … />`.
   */
  primaryAction?: ReactNode;
  /** Render the loading chrome (rail / header placeholders) instead of the live shell. */
  chromeLoading?: boolean;
  children: ReactNode;
};

/**
 * Framed AppShell demo: chrome is absolute inside a relative box so it never covers the page.
 * Nav is local state (hash hrefs, no routing).
 */
export function ScreenFrame({
  screen,
  title,
  layout = "auto",
  primaryAction,
  chromeLoading = false,
  children,
}: ScreenFrameProps) {
  const [path, setPath] = useState(`#${SCREEN_NAV[screen]}`);
  const viewportDesktop = useIsDesktopViewport();
  const desktop = layout === "desktop" || (layout === "auto" && viewportDesktop);

  const content = <div className="ui-fade-slide-in">{children}</div>;

  return (
    <div
      data-testid={`ui-lab-screen-${screen}`}
      className="relative h-160 overflow-hidden rounded-2xl border border-transparent bg-background shadow-lg"
    >
      {chromeLoading ? (
        <AppShellSkeleton layout={layout} positionMode="container">
          {children}
        </AppShellSkeleton>
      ) : (
        <AppShell
          items={SHELL_ITEMS}
          currentPath={path}
          onNavigate={setPath}
          brandMark={SHELL_BRAND_MARK}
          brandLabel={SHELL_BRAND_LABEL}
          mobileTitle={title}
          layout={layout}
          positionMode="container"
          headerEnd={<Avatar name="Jeanne Martin" size="sm" />}
          desktopHeaderEnd={
            primaryAction && desktop ? (
              <div data-testid="ui-lab-primary-action">{primaryAction}</div>
            ) : null
          }
          railFooter={SHELL_RAIL_FOOTER}
        >
          {content}
          {primaryAction && !desktop ? (
            <div
              data-testid="ui-lab-primary-action"
              className="sticky bottom-16 z-10 -mx-5 mt-8 border-t border-border/40 bg-surface p-4 pb-[max(var(--token-space-3),env(safe-area-inset-bottom))]"
            >
              {primaryAction}
            </div>
          ) : null}
        </AppShell>
      )}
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
    <div className={cn("mb-8 flex flex-col gap-2", className)}>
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
    <div className="flex flex-col items-start gap-6" data-testid="ui-lab-error">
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
