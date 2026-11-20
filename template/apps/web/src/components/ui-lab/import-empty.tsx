"use client";

import { Card } from "@repo/ui";
import { useState, type DragEvent } from "react";
import { ImportEmptyCard } from "./import-empty-card.tsx";

function useDragPick(onPick: () => void) {
  const [dragging, setDragging] = useState(false);
  function onDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }
  function onDragLeave(event: DragEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  }
  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    onPick();
  }
  return { dragging, onDragOver, onDragLeave, onDrop };
}

/** Whole zone is a drop target (fake drop = fake pick) and a click target. */
export function ImportEmpty({ onPick }: { onPick: () => void }) {
  const drag = useDragPick(onPick);
  return (
    <Card
      data-testid="ui-lab-import-drop"
      data-dragging={drag.dragging ? "true" : undefined}
      onDragEnter={drag.onDragOver}
      onDragOver={drag.onDragOver}
      onDragLeave={drag.onDragLeave}
      onDrop={drag.onDrop}
      onClick={onPick}
      className="ui-crossfade flex cursor-pointer flex-col items-center gap-6 border-2 border-dashed border-border px-8 py-16 text-center shadow-none transition-colors hover:border-primary/40 hover:shadow-none data-[dragging=true]:border-primary data-[dragging=true]:bg-primary-subtle/40"
    >
      <ImportEmptyCard onPick={onPick} />
    </Card>
  );
}