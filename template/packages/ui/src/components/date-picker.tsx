"use client";

import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  useId,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
} from "react";
import { cn } from "../lib/cn.ts";
import {
  daysInMonth,
  startOffset,
  toIsoDate,
  viewFromIso,
  WEEKDAYS,
} from "../lib/date-picker-utils.ts";
import { formatIsoDateFr } from "../lib/iso-date.ts";
import { Button } from "./button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export type DatePickerProps = {
  /** ISO date YYYY-MM-DD ("" / undefined = none). */
  value?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  /** Earliest selectable ISO date. */
  min?: string | undefined;
  /** Latest selectable ISO date. */
  max?: string | undefined;
  className?: string | undefined;
};

/** Calendar grid (Monday first, French labels). */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  className,
}: DatePickerProps) {
  const initial = viewFromIso(value);
  const [view, setView] = useState({ year: initial.year, month: initial.month });
  const selected = value ?? "";
  const today = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const cells = useMemo(() => {
    const total = daysInMonth(view.year, view.month);
    const offset = startOffset(view.year, view.month);
    return Array.from({ length: offset + total }, (_, i) =>
      i < offset ? null : i - offset + 1,
    );
  }, [view]);

  const monthLabel = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
  }).format(new Date(view.year, view.month, 1));

  function shiftMonth(delta: number) {
    setView((v) => {
      const d = new Date(v.year, v.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  return (
    <div
      className={cn(
        "w-72 rounded-xl border border-transparent bg-surface p-3 text-foreground shadow-lg",
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <Button
          variant="secondary"
          size="icon"
          className="size-8 min-h-8 min-w-8"
          aria-label="Mois précédent"
          onClick={() => shiftMonth(-1)}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <span className="text-sm font-medium capitalize" aria-live="polite">
          {monthLabel}
        </span>
        <Button
          variant="secondary"
          size="icon"
          className="size-8 min-h-8 min-w-8"
          aria-label="Mois suivant"
          onClick={() => shiftMonth(1)}
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-foreground-muted">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <span key={`empty-${i}`} />;
          const iso = toIsoDate(view.year, view.month, day);
          const isSelected = selected === iso;
          const disabled = Boolean((min && iso < min) || (max && iso > max));
          const label = new Intl.DateTimeFormat("fr-FR", {
            dateStyle: "full",
          }).format(new Date(view.year, view.month, day));
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              aria-label={label}
              aria-pressed={isSelected}
              aria-current={iso === today ? "date" : undefined}
              onClick={() => onChange?.(iso)}
              className={cn(
                "h-9 rounded-md text-sm text-foreground transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                "disabled:pointer-events-none disabled:opacity-40",
                iso === today && !isSelected && "ring-1 ring-primary/60",
                isSelected
                  ? "bg-primary text-primary-fg hover:bg-primary-hover"
                  : "hover:bg-primary-subtle/50",
              )}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export type DatePickerFieldProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "value" | "onChange"
> & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
  label?: string | undefined;
  min?: string | undefined;
  max?: string | undefined;
};

/** Popover trigger + calendar. Trigger is content-width (never full width). */
export function DatePickerField({
  value,
  onChange,
  placeholder = "Choisir une date",
  label,
  min,
  max,
  className,
  id,
  ...triggerProps
}: DatePickerFieldProps) {
  const autoId = useId();
  const triggerId = id ?? `${autoId}-trigger`;
  const labelId = `${autoId}-label`;
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <span id={labelId} className="text-sm font-medium text-foreground">
          {label}
        </span>
      ) : null}
      <div className="inline-flex items-center gap-1">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              id={triggerId}
              variant="surface"
              aria-haspopup="dialog"
              aria-labelledby={label ? `${labelId} ${triggerId}` : undefined}
              className={cn(
                "min-w-40 justify-start font-normal",
                !value && "text-foreground-muted",
                className,
              )}
              {...triggerProps}
            >
              <Calendar className="size-4 shrink-0" aria-hidden />
              <span>{value ? formatIsoDateFr(value) : placeholder}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-auto max-w-none border-0 bg-transparent p-0 shadow-none"
          >
            <DatePicker
              // Remount per open so the view follows the current value.
              key={String(open)}
              value={value}
              min={min}
              max={max}
              onChange={(next) => {
                onChange(next);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        {value ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Effacer la date"
            onClick={() => onChange("")}
          >
            <X className="size-4" aria-hidden />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export type DateRangeValue = { from: string; to: string };

export type DateRangePickerProps = {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  labels?: { from: string; to: string };
  placeholders?: { from: string; to: string };
  className?: string | undefined;
  /** Prefix for trigger test ids: `${testId}-from` / `${testId}-to`. */
  testId?: string | undefined;
};

/** Two linked date fields: `to` can't precede `from`. */
export function DateRangePicker({
  value,
  onChange,
  labels = { from: "Du", to: "Au" },
  placeholders = { from: "Date de début", to: "Date de fin" },
  className,
  testId,
}: DateRangePickerProps) {
  return (
    <div className={cn("flex flex-wrap items-end gap-3", className)}>
      <DatePickerField
        label={labels.from}
        placeholder={placeholders.from}
        value={value.from}
        max={value.to || undefined}
        data-testid={testId ? `${testId}-from` : undefined}
        onChange={(from) =>
          onChange({
            from,
            to: from && value.to && value.to < from ? from : value.to,
          })
        }
      />
      <span className="hidden pb-3 text-foreground-muted sm:inline" aria-hidden>
        →
      </span>
      <DatePickerField
        label={labels.to}
        placeholder={placeholders.to}
        value={value.to}
        min={value.from || undefined}
        data-testid={testId ? `${testId}-to` : undefined}
        onChange={(to) => onChange({ from: value.from, to })}
      />
    </div>
  );
}
