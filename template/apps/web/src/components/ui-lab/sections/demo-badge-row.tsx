"use client";

import { Badge } from "@repo/ui";

export function DemoBadgeRow() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge>Neutral</Badge>
      <Badge variant="primary">Primary</Badge>
      <Badge variant="primary-solid">Primary solid</Badge>
      <Badge variant="success" dot>
        Success
      </Badge>
      <Badge variant="warning" dot>
        Warning
      </Badge>
      <Badge variant="destructive" dot>
        Destructive
      </Badge>
      <Badge variant="info" dot>
        Info
      </Badge>
      <Badge size="sm" variant="info">
        sm
      </Badge>
    </div>
  );
}