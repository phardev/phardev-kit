"use client";

import { Search } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { cn } from "../lib/cn.ts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.tsx";

export type CommandPaletteItem = {
  id: string;
  label: string;
  /** Hint displayed on the right (e.g. `⌘↵`). Display only — binding is up to the caller. */
  shortcut?: string | undefined;
  onSelect: () => void;
};

export type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: CommandPaletteItem[];
  placeholder?: string;
  /** Accessible dialog title (visually hidden). */
  title?: string;
};

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * ⌘K-style palette built on Dialog: search, ↑/↓ to move, Enter to run, Escape to close
 * (focus returns to the element focused before opening). The caller owns the global
 * shortcut (`metaKey || ctrlKey` + `k`).
 */
export function CommandPalette({
  open,
  onOpenChange,
  commands,
  placeholder = "Rechercher une commande…",
  title = "Palette de commandes",
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const listId = useId();

  const results = useMemo(() => {
    const q = normalize(query.trim());
    return q ? commands.filter((c) => normalize(c.label).includes(q)) : commands;
  }, [commands, query]);

  const activeIndex = Math.min(active, Math.max(0, results.length - 1));
  const activeItem = results[activeIndex];

  // Reset the search and remember the focused element whenever the palette opens
  // (layout effect: runs before Radix moves focus into the dialog).
  useLayoutEffect(() => {
    if (open) {
      const el = document.activeElement;
      returnFocusRef.current = el instanceof HTMLElement && el !== document.body ? el : null;
      setQuery("");
      setActive(0);
    }
  }, [open]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    el?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, results]);

  function run(item: CommandPaletteItem) {
    onOpenChange(false);
    item.onSelect();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(results.length ? (activeIndex + 1) % results.length : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(results.length ? (activeIndex - 1 + results.length) % results.length : 0);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeItem) run(activeItem);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="command-palette"
        className="gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(event) => {
          // Focus the search field (not the close button).
          event.preventDefault();
          inputRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          // No DialogTrigger here: hand focus back to whatever had it before opening.
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">
          Tapez pour filtrer, flèches pour naviguer, Entrée pour lancer, Échap pour fermer.
        </DialogDescription>
        <div className="flex items-center gap-3 border-b border-border/40 px-5 pr-14">
          <Search className="size-4 shrink-0 text-foreground-muted" aria-hidden />
          <input
            ref={inputRef}
            data-testid="command-palette-input"
            type="text"
            role="combobox"
            aria-label="Rechercher une commande"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={activeItem ? `${listId}-${activeItem.id}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            value={query}
            placeholder={placeholder}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="h-14 w-full bg-transparent text-md text-foreground outline-none placeholder:text-foreground-muted"
          />
        </div>
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Commandes"
          className="h-72 overflow-y-auto p-2"
        >
          {results.length === 0 ? (
            <li role="presentation" className="px-3 py-6 text-center text-sm text-foreground-muted">
              Aucune commande ne correspond.
            </li>
          ) : (
            results.map((item, index) => {
              const selected = index === activeIndex;
              return (
                <li
                  key={item.id}
                  id={`${listId}-${item.id}`}
                  role="option"
                  aria-selected={selected}
                  data-testid={`command-palette-item-${item.id}`}
                  onMouseMove={() => setActive(index)}
                  onClick={() => run(item)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm text-foreground",
                    selected && "bg-primary-subtle/50",
                  )}
                >
                  <span className="truncate">{item.label}</span>
                  {item.shortcut ? (
                    <kbd className="shrink-0 rounded-sm border border-border bg-background-subtle px-1.5 py-0.5 font-mono text-xs text-foreground-muted">
                      {item.shortcut}
                    </kbd>
                  ) : null}
                </li>
              );
            })
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
