"use client";

import { X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn.ts";
import { TONE_BORDER, TONE_SURFACE, TONE_TEXT, type Tone } from "../lib/tone.ts";

export type ToastVariant = "default" | Tone;

export type ToastInput = {
  title: string;
  description?: string | undefined;
  variant?: ToastVariant | undefined;
  /** Auto-dismiss delay in ms (default 5000, 0 = sticky). */
  duration?: number | undefined;
};

type ToastItem = ToastInput & { id: number; closing: boolean };

type ToastContextValue = {
  toast: (input: ToastInput) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const EXIT_MS = 200;
const DEFAULT_DURATION_MS = 5000;

/** Provides `useToast()` and renders the viewport. CSS transitions only. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const remove = useCallback((id: number) => {
    setItems((list) => list.filter((t) => t.id !== id));
    timers.current.delete(id);
  }, []);

  const dismiss = useCallback(
    (id: number) => {
      setItems((list) =>
        list.map((t) => (t.id === id ? { ...t, closing: true } : t)),
      );
      setTimeout(() => remove(id), EXIT_MS);
    },
    [remove],
  );

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      setItems((list) => [...list, { ...input, id, closing: false }]);
      const duration = input.duration ?? DEFAULT_DURATION_MS;
      if (duration > 0) {
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), duration),
        );
      }
      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    const active = timers.current;
    return () => {
      for (const timer of active.values()) clearTimeout(timer);
    };
  }, []);

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {items.map((item) => {
        const variant = item.variant ?? "default";
        return (
          <div
            key={item.id}
            role={variant === "destructive" ? "alert" : "status"}
            data-testid="toast"
            data-variant={variant}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-2xl border px-5 py-4 text-sm shadow-lg",
              "transition-[opacity,translate,transform] duration-200 ease-(--token-ease-out) starting:translate-y-3 starting:opacity-0",
              item.closing && "translate-y-3 opacity-0",
              variant === "default"
                ? "border-transparent bg-surface text-foreground"
                : cn(TONE_BORDER[variant], TONE_SURFACE[variant], TONE_TEXT[variant]),
            )}
          >
            <div className="flex-1">
              <p className="font-semibold">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5">{item.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Fermer la notification"
              onClick={() => onDismiss(item.id)}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export { ToastViewport };
