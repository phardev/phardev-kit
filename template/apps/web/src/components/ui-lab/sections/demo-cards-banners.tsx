"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, ProgressBar, Separator, StatusBanner } from "@repo/ui";

export function DemoCardsBanners() {
  return (
    <>
      <Card className="max-w-md" data-testid="ui-lab-card">
        <CardHeader>
          <CardTitle>Carte</CardTitle>
          <CardDescription>Description de la carte.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProgressBar label="Import" value={3} max={5} />
        </CardContent>
      </Card>
      <DemoStatusBanners />
      <Separator />
    </>
  );
}

function DemoStatusBanners() {
  return (
    <div className="grid max-w-md gap-3">
      <StatusBanner message="Information neutre" />
      <StatusBanner variant="success" title="Succès" message="Opération terminée." />
      <StatusBanner variant="warning" message="Attention requise." />
      <StatusBanner variant="destructive" message="Une erreur est survenue." />
      <StatusBanner variant="info" message="Pour info." />
    </div>
  );
}