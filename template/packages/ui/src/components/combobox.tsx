"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
} from "react";
import { cn } from "../lib/cn.ts";
import { FormFieldError } from "./form-field-error.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export type ComboboxOption = { value: string; label: string };

export type ComboboxProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "value" | "onChange"
> & {
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string | undefined;
  label?: string | undefined;
  error?: string | undefined;
  fullWidth?: boolean | undefined;
  searchPlaceholder?: string | undefined;
  emptyLabel?: string | undefined;
};

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Searchable single-select: Popover + listbox, keyboard driven. */
export function Combobox({
  value,
  onChange,
  options,
  placeholder = "Choisir…",
  label,
  error,
  fullWidth = false,
  searchPlaceholder = "Rechercher…",
  emptyLabel = "Aucun résultat",
  className,
  id,
  ...triggerProps
}: ComboboxProps) {
  const autoId = useId();
  const triggerId = id ?? `${autoId}-trigger`;
  const labelId = `${autoId}-label`;
  const listId = `${autoId}-list`;
  const errorId = `${autoId}-error`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return options;
    return options.filter((o) => normalize(o.label).includes(q));
  }, [options, query]);

  const selected = options.find((o) => o.value === value);
  const optionId = (index: number) => `${autoId}-opt-${index}`;
  const lastIndex = filtered.length - 1;
  const activeIndex = Math.min(active, Math.max(lastIndex, 0));

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setQuery("");
      const idx = options.findIndex((o) => o.value === value);
      setActive(idx >= 0 ? idx : 0);
    }
  }

  function choose(option: ComboboxOption) {
    onChange(option.value);
    setOpen(false);
    // Radix returns focus to the trigger on close; keep an explicit fallback.
    triggerRef.current?.focus();
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(activeIndex + 1, lastIndex));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(lastIndex, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) choose(option);
    }
    // Escape: handled by Radix Popover (closes + returns focus to trigger).
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5",
        fullWidth ? "w-full" : "w-fit",
      )}
    >
      {label ? (
        <span id={labelId} className="text-sm font-medium text-foreground">
          {label}
        </span>
      ) : null}
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            ref={triggerRef}
            type="button"
            id={triggerId}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-labelledby={label ? `${labelId} ${triggerId}` : undefined}
            aria-label={label ? undefined : (triggerProps["aria-label"] ?? placeholder)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && !open) {
                event.preventDefault();
                handleOpenChange(true);
              }
            }}
            className={cn(
              "inline-flex h-12 items-center justify-between gap-2 rounded-xl border bg-surface px-4 text-sm shadow-sm",
              "transition-[border-color,box-shadow]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              "disabled:cursor-not-allowed disabled:opacity-50",
              fullWidth ? "w-full" : "min-w-48",
              error ? "border-destructive" : "border-border/60",
              selected ? "text-foreground" : "text-foreground-muted",
              className,
            )}
            {...triggerProps}
          >
            <span className="truncate">{selected?.label ?? placeholder}</span>
            <ChevronDown className="size-4 shrink-0 text-foreground-muted" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) min-w-56 p-2"
        >
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-label={label ? `${label} — rechercher` : "Rechercher"}
            aria-activedescendant={
              filtered.length > 0 ? optionId(activeIndex) : undefined
            }
            value={query}
            placeholder={searchPlaceholder}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onSearchKeyDown}
            className="mb-2 h-10 w-full rounded-lg border border-border/60 bg-surface px-3 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
          <ul
            id={listId}
            role="listbox"
            aria-label={label ?? placeholder}
            className="max-h-60 overflow-y-auto"
          >
            {filtered.length === 0 ? (
              <li
                role="presentation"
                className="px-3 py-2 text-sm text-foreground-muted"
              >
                {emptyLabel}
              </li>
            ) : (
              filtered.map((option, index) => (
                <li
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={option.value === value}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm text-foreground",
                    index === activeIndex && "bg-primary-subtle/50",
                  )}
                >
                  <span className="truncate">{option.label}</span>
                  {option.value === value ? (
                    <Check className="size-4 shrink-0" aria-hidden />
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </PopoverContent>
      </Popover>
      <FormFieldError id={errorId} message={error} />
    </div>
  );
}
