/**
 * Semantic tone classes (muted surface + readable text).
 * Text mixes the tone toward `foreground` so small text stays ≥ 4.5:1 on *-muted backgrounds.
 */
export type Tone = "success" | "warning" | "destructive" | "info";

export const TONE_TEXT: Record<Tone, string> = {
  success:
    "text-[color-mix(in_oklch,var(--color-success),var(--color-foreground)_45%)]",
  warning:
    "text-[color-mix(in_oklch,var(--color-warning),var(--color-foreground)_55%)]",
  destructive:
    "text-[color-mix(in_oklch,var(--color-destructive),var(--color-foreground)_35%)]",
  info: "text-[color-mix(in_oklch,var(--color-info),var(--color-foreground)_40%)]",
};

export const TONE_SURFACE: Record<Tone, string> = {
  success: "bg-success-muted",
  warning: "bg-warning-muted",
  destructive: "bg-destructive-muted",
  info: "bg-info-muted",
};

export const TONE_BORDER: Record<Tone, string> = {
  success: "border-success/40",
  warning: "border-warning/40",
  destructive: "border-destructive/30",
  info: "border-info/40",
};
