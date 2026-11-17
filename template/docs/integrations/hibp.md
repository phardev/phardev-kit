# Intégration — hibp

- **Statut** : actif
- **Propriétaire** : kit (référence Lot 6)
- **Adaptateur** : `packages/integrations/hibp`

## Format des échanges

- Direction : sortant
- Transport : HTTPS `GET /range/{prefix}` (Have I Been Pwned)
- Payloads : corps texte `SUFFIX:COUNT` validé ligne à ligne (Zod)

## Échecs et retries

- k-anonymity : seul le préfixe SHA-1 (5 caractères) quitte le processus
- Timeout : **fail-open** — mot de passe accepté + log d'avertissement `hibp_timeout_allow` (ADR-0006)
- Autres erreurs HTTP : remontées à l'appelant
- Pas d'outbox (contrôle synchrone au signup / change / reset password)

## Planification

- Webhooks : non

## Limites

- Timeout défaut : 5 s (`integrations.defaultTimeoutMs`)
- Header `Add-Padding: true` pour réduire les fuites de timing

## Sandbox / accès

- API publique, pas de secret
- Désactiver : `HIBP_ENABLED=0`
- Contrat live : `HIBP_CONTRACT=1` (jamais en CI kit)

## Pièges

- Ne jamais envoyer le SHA-1 complet ni le mot de passe en clair
- Fail-open timeout ≠ fail-open erreur HTTP

## Observabilité

- Log JSON `hibp_timeout_allow` ; pas de PII
