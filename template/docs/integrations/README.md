# Intégrations

Une fiche `docs/integrations/<service>.md` **par** service externe (KIT-0022).
Vérifiée en CI. Adapter = `packages/integrations/<service>` (client Zod, fake, contrat).

## Modèle de fiche

Copier vers `docs/integrations/<service>.md` :

```markdown
# Intégration — <service>

- **Statut** : brouillon | actif | déprécié
- **Propriétaire** :
- **Adaptateur** : `packages/integrations/<service>`

## Format des échanges

- Direction : sortant | entrant | bidirectionnel
- Transport : HTTPS | webhook | sync planifiée
- Payloads : (lien schémas Zod / exemples anonymisés)

## Échecs et retries

- Codes / cas d'échec connus
- Politique de retry (outbox)
- File des échecs + alerte
- Idempotence (`ref_externe`, chercher avant créer)

## Planification

- Webhooks : oui / non
- Si webhooks + horodatage fournisseur : `requiresTimestamp: true` (absence → refus)
- Exemption horodatage : seulement si le fournisseur n'en envoie jamais — documenter explicitement ici + `requiresTimestamp: false`
- Si non webhook : curseur, fréquence, worker à IP fixe


## Limites

- Rate limits, tailles, timeouts

## Sandbox / accès

- URL sandbox, comptes de test, secrets (noms SSM seulement)
- IP allowlist

## Pièges

-

## Observabilité

- Métriques : appels, erreurs, latence, taille outbox
```

## Index

| Service | Fiche | Adaptateur |
|---|---|---|
| ses | [ses.md](./ses.md) | `packages/integrations/ses` |
| hibp | [hibp.md](./hibp.md) | `packages/integrations/hibp` |
