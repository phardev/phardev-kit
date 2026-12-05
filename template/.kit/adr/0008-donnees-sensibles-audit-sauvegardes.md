# ADR-0008 — Classification des données, chiffrement, journal d'audit, sauvegardes

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le projet client B (mobile + API) manipule NIR, IBAN / mandats SEPA, contrats, heures et paie ; le projet client A (plateforme commerciale multi-tenant) des ventes et accords confidentiels. projet audité antérieur : secret 2FA en clair, erreurs complètes dans les logs, rétention d'une journée.

## Décision

- **Chaque colonne a une classe** dans le schéma Drizzle : `public | interne | confidentiel | personnel | sensible`. La CI échoue si une colonne n'a pas de classe.
- `sensible` : chiffrement au niveau du champ via AWS KMS (clé du compte du propriétaire) ; chaque lecture est journalisée. Recherche éventuelle via une empreinte dédiée.
- `personnel` et `sensible` : masqués automatiquement dans les logs (redaction pino générée depuis le schéma) ; inclus dans l'export et la suppression RGPD générés.
- **Journal d'audit** `audit.audit_log` en ajout seul (le rôle `app` n'a ni UPDATE ni DELETE) : actions de `core`, événements d'auth, lectures de données sensibles. Copie nocturne sur S3 Object Lock.
- **Sauvegardes** : RDS avec restauration à un instant précis, rétention ≥ 14 jours, **test de restauration scripté mensuel** avec compte rendu.
- Documentation RGPD générée depuis la classification : données personnelles par table, rétention par classe, brouillon de registre des traitements (skill `rgpd`).

## Conséquences

- Les colonnes chiffrées ne sont ni triables ni recherchables directement.
- Coût KMS : environ 1 $ par clé et par mois, plus l'usage.

## Alternatives rejetées

—

## Références

BDD-31, BDD-34, BDD-35, BDD-36, F-21, F-35, A09-2021, rétention RDS 1 jour (§6.3).

## Historique

- **2026-12-05** — `audit.extraMetaKeys` accepte le type **`boolean`** (Zod `z.boolean()`, `dataClass: "interne"`) pour les flags métier — éviter l’encodage `int` 0|1. (#116 / kit-proposal 030)
- **2026-11-30** — Point d’extension projet `kitConfig.audit.extraMetaKeys` + `configureAuditExtraMeta` : clés meta optionnelles bornées fusionnées dans `parseAuditMeta` au boot (sans fork du kit.lock ni INSERT hors allowlist). Chaque clé déclare `dataClass` ; seule `"interne"` est acceptée (la colonne `meta` reste `interne` — même traitement kit). `configureAuditExtraMeta(undefined)` est un no-op (ne remet pas à zéro un boot précédent). Demande Victor / revue #112. (#107 / kit-proposal 026)
- **2026-11-27** — Lot E : `auth.session.ip_address` / `user_agent` reclassés `personnel` (redaction pino + export / suppression RGPD via `rgpdPersonalColumnsFromTables`) ; `audit.audit_log` meta allowlist + clé optionnelle bornée `targetOrgIds: uuid[]` sans doublons (lectures admin cross-org, ids internes seulement). (#84 / 006, #92 / 018)
- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-12** — Lot 4d (KIT-0008, partiel) :
  - **Fait** : `KeyProvider` + `LocalKeyProvider` / `AwsKmsKeyProvider` (faux client) ; chiffrement par enveloppe des colonnes `sensible` (`createSensitiveCrypto`, AAD `schema.table.colonne:rowId`, cache DEK borné, rotation via `keyId`) ; `audit.audit_log` ajout seul (meta liste fermée) ; écritures auto `defineAction` (denied/error hors tx métier) + lectures sensibles agrégées + `AuthEventSink` réel ; logger pino avec redaction générée depuis la classification ; linter tenant par FK vers `auth.organization` (#24).
  - **Échec d'écriture audit** : pas de nouvelle tentative pour l'instant ; l'échec est écrit dans les logs applicatifs (sans donnée personnelle). Alerte dédiée prévue au Lot 8.
  - **Reste Lot 8** : KMS AWS réel, copie nocturne `audit_log` → S3 Object Lock, sauvegardes RDS + test de restauration scripté mensuel, infra SSM pour les clés maîtresses, alerte sur échec d'écriture `audit_log`.
