"use client";

import { Ellipsis } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import {
  RAIL_GAP_CLASS,
  RAIL_LABEL_CLASS,
  isShellItemActive,
  shellChromeClasses,
  shellPositionClass,
  splitBottomBarItems,
} from "../lib/shell-layout.ts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog.tsx";
import { Skeleton } from "./skeleton.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.tsx";

export type AppShellNavItem = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  showInBottomBar?: boolean;
};
export type AppShellLayout = "auto" | "desktop" | "mobile";
export type AppShellPositionMode = "viewport" | "container";

export type AppShellProps = {
  items: AppShellNavItem[];
  currentPath: string;
  /**
   * Rail brand as a single node. Prefer `brandMark` + `brandLabel` so the label can be
   * clipped while the rail is collapsed (the mark stays centered). Fallback only.
   */
  brand?: ReactNode;
  /** Rail brand mark (logo / initial) — always visible, centered in the collapsed rail. */
  brandMark?: ReactNode;
  /** Rail brand text — hidden (`max-w-0 opacity-0`) while collapsed, shown on hover / focus. */
  brandLabel?: ReactNode;
  mobileTitle: string;
  /** `auto` follows the viewport (md+ = rail); `desktop` / `mobile` force the chrome. */
  layout?: AppShellLayout;
  /** `viewport` = fixed chrome; `container` = absolute chrome inside a relative framed box. */
  positionMode?: AppShellPositionMode;
  /**
   * SPA-like navigation. When provided it replaces the default link behavior
   * (click is `preventDefault`-ed). Hash hrefs (`#…`) are always intercepted.
   */
  onNavigate?: (href: string) => void;
  /** Rendered in the mobile header and the desktop header. */
  headerEnd?: ReactNode;
  /** Desktop header only, before `headerEnd` (e.g. the screen's primary action). */
  desktopHeaderEnd?: ReactNode;
  /**
   * Rail footer. Wrap its text with `RAIL_LABEL_CLASS` so it is clipped while the rail
   * is collapsed.
   */
  railFooter?: ReactNode;
  children: ReactNode;
  className?: string;
};

const ITEM_BASE =
  "flex items-center rounded-xl text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50";
const ITEM_ACTIVE = "bg-primary-subtle text-primary-hover";
const ITEM_INACTIVE =
  "text-foreground-muted hover:bg-background-subtle hover:text-foreground";

export function AppShell({
  items,
  currentPath,
  brand,
  brandMark,
  brandLabel,
  mobileTitle,
  layout = "auto",
  positionMode = "viewport",
  onNavigate,
  headerEnd,
  desktopHeaderEnd,
  railFooter,
  children,
  className,
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const chrome = shellChromeClasses(layout);
  const pos = shellPositionClass(positionMode);
  const container = positionMode === "container";
  const { bar, overflow } = splitBottomBarItems(items);

  function handleClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (onNavigate) {
      event.preventDefault();
      onNavigate(href);
    } else if (href.startsWith("#")) {
      event.preventDefault();
    }
    setMoreOpen(false);
  }

  return (
    <div
      data-testid="app-shell"
      data-layout={layout}
      data-position-mode={positionMode}
      className={cn(
        "bg-background text-foreground",
        container ? "relative h-full min-h-128 overflow-hidden" : "min-h-dvh",
        className,
      )}
    >
      {/* Desktop icon rail — CSS-only hover/focus expand. */}
      <nav
        aria-label="Navigation principale"
        data-testid="app-shell-rail"
        className={cn(
          pos,
          "group/rail inset-y-0 left-0 z-30 w-16 flex-col overflow-hidden border-r border-border/40 bg-surface",
          "transition-[width,box-shadow] duration-(--token-motion-normal) hover:w-56 hover:shadow-md focus-within:w-56 focus-within:shadow-md",
          chrome.rail,
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center overflow-hidden px-4 whitespace-nowrap",
            brandMark ? RAIL_GAP_CLASS : null,
          )}
        >
          {brandMark ? (
            <>
              <span
                data-testid="app-shell-brand-mark"
                className="flex shrink-0 items-center justify-center"
              >
                {brandMark}
              </span>
              {brandLabel ? (
                <span data-testid="app-shell-brand-label" className={RAIL_LABEL_CLASS}>
                  {brandLabel}
                </span>
              ) : null}
            </>
          ) : (
            brand
          )}
        </div>
        <ul className="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
          {items.map((item) => {
            const active = isShellItemActive(currentPath, item.href);
            return (
              <li key={item.id}>
                <Tooltip delayDuration={400}>
                  <TooltipTrigger asChild>
                    <a
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      data-testid={`app-shell-nav-${item.id}`}
                      onClick={(event) => handleClick(event, item.href)}
                      className={cn(
                        ITEM_BASE,
                        "h-10 justify-center px-3.5 group-hover/rail:justify-start group-focus-within/rail:justify-start",
                        RAIL_GAP_CLASS,
                        active ? ITEM_ACTIVE : ITEM_INACTIVE,
                      )}
                    >
                      <span
                        aria-hidden
                        className="flex size-5 shrink-0 items-center justify-center"
                      >
                        {item.icon}
                      </span>
                      <span className={RAIL_LABEL_CLASS}>{item.label}</span>
                    </a>
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              </li>
            );
          })}
        </ul>
        {railFooter ? (
          <div className="shrink-0 overflow-hidden border-t border-border/40 p-2">
            {railFooter}
          </div>
        ) : null}
      </nav>

      {/* Mobile top header. */}
      <header
        data-testid="app-shell-mobile-header"
        className={cn(
          pos,
          "inset-x-0 top-0 z-30 h-14 items-center justify-between gap-3 border-b border-border/40 bg-surface px-4",
          chrome.mobileChrome,
        )}
      >
        <span className="truncate text-md font-semibold text-foreground">
          {mobileTitle}
        </span>
        {headerEnd ? <div className="flex shrink-0 items-center gap-2">{headerEnd}</div> : null}
      </header>

      {/* Content column — tabIndex so overflow regions stay keyboard-accessible (axe). */}
      <div
        data-testid="app-shell-content"
        role="region"
        aria-label="Contenu principal"
        tabIndex={0}
        className={cn(
          container ? "absolute inset-0 overflow-y-auto" : "min-h-dvh",
          chrome.content,
        )}
      >
        {headerEnd || desktopHeaderEnd ? (
          <div
            data-testid="app-shell-desktop-header"
            className={cn(
              "sticky top-0 z-20 h-14 items-center justify-end gap-4 border-b border-border/40 bg-surface px-8",
              chrome.desktopHeader,
            )}
          >
            {desktopHeaderEnd}
            {headerEnd}
          </div>
        ) : null}
        <main className="p-5 md:p-10">{children}</main>
      </div>

      {/* Mobile bottom bar. */}
      <nav
        aria-label="Navigation mobile"
        data-testid="app-shell-bottom-bar"
        className={cn(
          pos,
          "inset-x-0 bottom-0 z-30 h-16 items-stretch border-t border-border/40 bg-surface px-1",
          chrome.mobileChrome,
        )}
      >
        {bar.map((item) => {
          const active = isShellItemActive(currentPath, item.href);
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              data-testid={`app-shell-bottom-${item.id}`}
              onClick={(event) => handleClick(event, item.href)}
              className={cn(
                ITEM_BASE,
                "m-1 min-w-0 flex-1 flex-col justify-center gap-0.5 text-xs",
                active ? ITEM_ACTIVE : ITEM_INACTIVE,
              )}
            >
              <span aria-hidden className="flex size-5 items-center justify-center">
                {item.icon}
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </a>
          );
        })}
        {overflow.length > 0 ? (
          <button
            type="button"
            data-testid="app-shell-more"
            aria-haspopup="dialog"
            onClick={() => setMoreOpen(true)}
            className={cn(
              ITEM_BASE,
              "m-1 min-w-0 flex-1 flex-col justify-center gap-0.5 text-xs",
              ITEM_INACTIVE,
            )}
          >
            <Ellipsis aria-hidden className="size-5" />
            <span>Plus</span>
          </button>
        ) : null}
      </nav>

      {/* Overflow items. */}
      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent data-testid="app-shell-more-dialog">
          <DialogHeader>
            <DialogTitle>Plus</DialogTitle>
            <DialogDescription>Autres sections de l&apos;application.</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-1">
            {overflow.map((item) => {
              const active = isShellItemActive(currentPath, item.href);
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    data-testid={`app-shell-more-${item.id}`}
                    onClick={(event) => handleClick(event, item.href)}
                    className={cn(
                      ITEM_BASE,
                      "h-12 gap-3 px-3",
                      active ? ITEM_ACTIVE : ITEM_INACTIVE,
                    )}
                  >
                    <span aria-hidden className="flex size-5 items-center justify-center">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export type AppShellSkeletonProps = {
  layout?: AppShellLayout;
  positionMode?: AppShellPositionMode;
  /** Skeleton nav entries in the rail (default 5). */
  itemCount?: number;
  children?: ReactNode;
  className?: string;
};

/** Loading chrome (rail + header placeholders). Screens usually prefer content skeletons. */
export function AppShellSkeleton({
  layout = "auto",
  positionMode = "viewport",
  itemCount = 5,
  children,
  className,
}: AppShellSkeletonProps) {
  const chrome = shellChromeClasses(layout);
  const pos = shellPositionClass(positionMode);
  const container = positionMode === "container";
  return (
    <div
      aria-busy="true"
      data-testid="app-shell-skeleton"
      className={cn(
        "bg-background",
        container ? "relative h-full min-h-128 overflow-hidden" : "min-h-dvh",
        className,
      )}
    >
      <div
        className={cn(
          pos,
          "inset-y-0 left-0 z-30 w-16 flex-col gap-2 border-r border-border/40 bg-surface p-3",
          chrome.rail,
        )}
      >
        <Skeleton className="mb-2 h-8 w-full" />
        {Array.from({ length: itemCount }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
      <div
        className={cn(
          pos,
          "inset-x-0 top-0 z-30 h-14 items-center border-b border-border/40 bg-surface px-4",
          chrome.mobileChrome,
        )}
      >
        <Skeleton className="h-5 w-32" />
      </div>
      <div
        role="region"
        aria-label="Contenu principal"
        tabIndex={0}
        className={cn(container ? "absolute inset-0 overflow-y-auto" : "min-h-dvh", chrome.content)}
      >
        <div className="p-5 md:p-10">{children}</div>
      </div>
    </div>
  );
}
