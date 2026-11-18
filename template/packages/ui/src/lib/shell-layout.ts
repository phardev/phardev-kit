/**
 * AppShell layout helpers — CSS class sets per chrome part.
 * `auto` follows the viewport (md breakpoint); `desktop` / `mobile` force the chrome
 * (lab preview). Pure functions so the class strings stay static for Tailwind.
 */
export type AppShellLayoutMode = "auto" | "desktop" | "mobile";
export type AppShellPosition = "viewport" | "container";

export type ShellNavEntry = { id: string; showInBottomBar?: boolean | undefined };

/** Max items shown directly in the mobile bottom bar (overflow button is extra). */
export const BOTTOM_BAR_MAX = 5;

export type ShellChromeClasses = {
  /** Desktop icon rail (visibility). */
  rail: string;
  /** Desktop in-flow header (visibility). */
  desktopHeader: string;
  /** Mobile top header + bottom bar (visibility). */
  mobileChrome: string;
  /** Padding applied to the content column to clear the chrome. */
  content: string;
};

const CHROME: Record<AppShellLayoutMode, ShellChromeClasses> = {
  auto: {
    rail: "hidden md:flex",
    desktopHeader: "hidden md:flex",
    mobileChrome: "flex md:hidden",
    content: "pt-14 pb-16 md:pt-0 md:pb-0 md:pl-16",
  },
  desktop: {
    rail: "flex",
    desktopHeader: "flex",
    mobileChrome: "hidden",
    content: "pl-16",
  },
  mobile: {
    rail: "hidden",
    desktopHeader: "hidden",
    mobileChrome: "flex",
    content: "pt-14 pb-16",
  },
};

/**
 * Rail text (brand label, nav labels, footer text): fully clipped while the rail is
 * collapsed (`w-16`), revealed on hover / focus-within. Static strings for Tailwind.
 */
export const RAIL_LABEL_CLASS =
  "min-w-0 max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-[max-width,opacity] duration-(--token-motion-normal) group-hover/rail:max-w-40 group-hover/rail:opacity-100 group-focus-within/rail:max-w-40 group-focus-within/rail:opacity-100";

/** Gap between a rail icon and its label: 0 collapsed so the icon stays centered. */
export const RAIL_GAP_CLASS =
  "gap-0 transition-[background-color,color,gap] group-hover/rail:gap-3 group-focus-within/rail:gap-3";

export function shellChromeClasses(layout: AppShellLayoutMode): ShellChromeClasses {
  return CHROME[layout];
}

/** `fixed` against the viewport, `absolute` inside a `relative` framed box. */
export function shellPositionClass(position: AppShellPosition): string {
  return position === "container" ? "absolute" : "fixed";
}

/** Active when the path equals the href or lives below it (`/a` active on `/a/b`). */
export function isShellItemActive(currentPath: string, href: string): boolean {
  if (href.startsWith("#")) return currentPath === href;
  if (currentPath === href) return true;
  return href !== "/" && currentPath.startsWith(`${href}/`);
}

/**
 * Split items between the bottom bar and the overflow sheet.
 * Flagged items go to the bar (max 5); when none is flagged, every item is a candidate.
 */
export function splitBottomBarItems<T extends ShellNavEntry>(
  items: T[],
): { bar: T[]; overflow: T[] } {
  const flagged = items.filter((item) => item.showInBottomBar);
  const candidates = flagged.length > 0 ? flagged : items;
  const bar = candidates.slice(0, BOTTOM_BAR_MAX);
  const inBar = new Set(bar.map((item) => item.id));
  return { bar, overflow: items.filter((item) => !inBar.has(item.id)) };
}
