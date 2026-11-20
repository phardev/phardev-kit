"use client";

import { Input, PasswordInput, Textarea } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoInputFields({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="grid max-w-xl gap-6">
      <Input
        label="Recherche avec icône"
        type="search"
        placeholder="Rechercher un dossier…"
        value={demo.search}
        onChange={(event) => demo.setSearch(event.target.value)}
        data-testid="ui-lab-search-input"
      />
      <Input
        label="Montant (icône finale)"
        placeholder="0,00"
        mono
        trailingIcon={<span aria-hidden>€</span>}
        data-testid="ui-lab-trailing-input"
      />
      <Input label="Nom" placeholder="Jeanne Martin" />
      <Input label="E-mail" defaultValue="invalide" error="Adresse e-mail invalide" />
      <Input label="Recherche (sm)" size="sm" placeholder="Rechercher…" />
      <PasswordInput label="Mot de passe" hint="12 caractères minimum" />
      <Textarea label="Message" placeholder="Votre message…" />
    </div>
  );
}