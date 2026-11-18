# Intégration — ses

- **Statut** : actif
- **Propriétaire** : kit (référence Lot 6)
- **Adaptateur** : `packages/integrations/ses`

## Format des échanges

- Direction : sortant
- Transport : HTTPS (AWS SES v2 `SendEmail`)
- Payloads : `sesSendInputSchema` (`to`, `subject`, `text`) — Zod

## Échecs et retries

- Codes : erreurs AWS SES (quota, identité non vérifiée, throttling)
- Politique de retry : via outbox worker si l'envoi est enqueue ; appels sync auth (reset / invite) échouent immédiatement
- File des échecs + alerte : outbox `dead` + log `outbox_dead`
- Idempotence : **SES v2 `SendEmail` n'accepte pas de clé d'idempotence** — l'adaptateur reçoit quand même `idempotencyKey` (= id outbox) mais ne peut pas la transmettre. Un message outbox = un envoi ; ne pas rejouer manuellement le même id.


## Planification

- Webhooks : non
- Sync : non — envoi à la demande

## Limites

- Timeout défaut : `kit.config.integrations.defaultTimeoutMs` (5 s)
- Taille sujet / corps : bornées dans le schéma Zod

## Sandbox / accès

- Secrets SSM : credentials AWS du runtime (pas de clé dans le repo)
- Env : `SES_FROM_EMAIL`, `SES_REGION` ou `AWS_REGION`
- Contrat live : `SES_CONTRACT=1` + boîte `SES_CONTRACT_TO` (simulateur SES)

## Pièges

- Identité / domaine expéditeur doivent être vérifiés dans SES
- Ne pas logger le corps des e-mails (données personnelles)

## Observabilité

- Métriques : appels, erreurs, latence ; outbox si enqueue
