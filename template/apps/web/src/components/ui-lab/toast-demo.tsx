"use client";

import { Button, useToast } from "@repo/ui";

export function ToastDemo() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-4">
      <Button
        type="button"
        variant="secondary"
        data-testid="ui-lab-toast-trigger"
        onClick={() =>
          toast({ title: "Enregistré", description: "Modification prise en compte.", variant: "success" })
        }
      >
        Toast succès
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={() =>
          toast({ title: "Échec", description: "Réessayez plus tard.", variant: "destructive" })
        }
      >
        Toast erreur
      </Button>
    </div>
  );
}