"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@repo/ui";

export function DemoDialogBlock() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" data-testid="ui-lab-dialog-trigger">
          Ouvrir le dialogue
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmer l&apos;action</DialogTitle>
          <DialogDescription>
            Cette action est réversible depuis le laboratoire UI.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" data-testid="ui-lab-dialog-close">
              Annuler
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>Confirmer</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}