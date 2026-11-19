"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@repo/ui";
import { KPIS } from "./fake-data.ts";

export function ShellKpiCards() {
  return (
    <div className="ui-crossfade grid gap-6 md:grid-cols-2">
      {KPIS.map((kpi) => (
        <Card key={kpi.id}>
          <CardHeader>
            <CardTitle>{kpi.label}</CardTitle>
            <CardDescription>{kpi.delta}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-lg font-semibold text-foreground">{kpi.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}