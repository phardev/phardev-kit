"use client";

import { DashboardKpiGrid } from "./dashboard-kpi-grid.tsx";
import { DashboardRecentTable } from "./dashboard-recent-table.tsx";

export function DashboardReady() {
  return (
    <div className="ui-crossfade flex flex-col gap-8">
      <DashboardKpiGrid />
      <DashboardRecentTable />
    </div>
  );
}