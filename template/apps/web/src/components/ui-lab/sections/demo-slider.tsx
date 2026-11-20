"use client";

import { Slider } from "@repo/ui";

export function DemoSlider({ volume, setVolume }: { volume: number; setVolume: (v: number) => void }) {
  return (
    <div className="flex max-w-md flex-col gap-2">
      <div className="flex items-center justify-between text-sm text-foreground-muted">
        <span>Volume</span>
        <span className="font-mono" data-testid="ui-lab-slider-value">
          {volume}
        </span>
      </div>
      <Slider
        aria-label="Volume"
        data-testid="ui-lab-slider"
        value={volume}
        onValueChange={setVolume}
        min={0}
        max={100}
        step={5}
      />
    </div>
  );
}