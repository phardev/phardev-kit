"use client";

import { Badge, Card } from "@repo/ui";
import { KPIS } from "./fake-data.ts";

export function DashboardKpiGrid() {
  return (
    <div className="ui-stagger-children grid grid-cols-2 gap-6 lg:grid-cols-4" data-testid="ui-lab-dashboard-kpis">
      {KPIS.map((kpi) => (
        <Card key={kpi.id} className="flex flex-col gap-2 p-6" data-testid={`ui-lab-kpi-${kpi.id}`}>
          <p className="text-sm text-foreground-muted">{kpi.label}</p>
          <p className="font-mono text-lg font-semibold text-foreground">{kpi.value}</p>
          <Badge variant={kpi.tone} size="sm" className="self-start">
            {kpi.delta}
          </Badge>
        </Card>
      ))}
    </div>
  );
}