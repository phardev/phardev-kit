# Rotation des clés de chiffrement enveloppe

Couvre `AUTH_FIELD_ENCRYPTION_KEY` / KeyProvider (colonnes `sensible`,
codes de secours, outbox, inbound). **Ne jamais journaliser la matière
des clés** — le `keyId` seul est autorisé dans les logs / `audit_log`.

Référence ADR-0008. Job worker : `crypto.reencrypt_batch` (idempotent).
**Ne jamais lancer le job sur une base réelle hors procédure ops
validée** — tests uniquement sur base jetable.

---

## A. Clé locale (dev / CI / hébergement sans KMS)

Procédure dual-key en 5 étapes :

1. **Générer** une nouvelle clé maîtresse 32 octets (base64) et un nouvel
   `AUTH_FIELD_ENCRYPTION_KEY_ID` (ex. `local-v2`).
2. **Déployer** sans couper l’ancienne lecture :
   - `AUTH_FIELD_ENCRYPTION_KEY` = nouvelle matière ;
   - `AUTH_FIELD_ENCRYPTION_KEY_ID` = `local-v2` ;
   - `AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS` = `local-v1:<ancienne_base64>`
     (liste `keyId:base64` séparée par des virgules).
   - Refus au démarrage si format invalide, `keyId` en double, ou clé
     courante aussi listée dans les précédentes.
3. **Redémarrer** les process (api / worker / auth). Les lectures des
   enveloppes `local-v1` restent possibles ; les nouvelles écritures
   utilisent `local-v2`.
4. **Rechiffrer** : laisser le worker exécuter `runEnvelopeReencrypt` /
   `runReencryptBatch` par lots jusqu’à `done` (reprise par état : chaque
   lot sélectionne les lignes dont le `keyId` ≠ clé courante ; relancer
   après interruption est sûr — déjà sous `local-v2` = no-op). Vérifier
   `audit_log` : action `crypto.reencrypt_batch`, `sensitiveRowCount`,
   `sourceKeyCounts` (tous les `keyId` source + compteurs) → `keyId`
   cible. Codes de secours (`auth.two_factor`) : job dédié avec rôle
   `auth_svc` / migrator (hors grants worker).
5. **Retirer** `AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS` et l’ancienne matière
   du store de secrets une fois le rechiffrement validé (échantillon +
   absence d’enveloppes `phardev-env-v1:local-v1:`).

Un blob dont le `keyId` est inconnu → erreur `CRYPTO_KEY_UNKNOWN`
(jamais de retour vide ni de repli silencieux).

---

## B. AWS KMS (prod)

1. **Rotation automatique KMS** : activer la rotation annuelle (ou la
   politique org) sur la CMK utilisée par `AwsKmsKeyProvider`.
2. **Ce que ça couvre** : AWS fait tourner le *backing key material*
   tout en gardant le même `KeyId` / alias. Les ciphertext DEK déjà
   wrappés restent déchiffrables — **pas besoin** de dual-key applicatif
   pour une rotation KMS pure.
3. **Quand rechiffrer quand même les DEK / enveloppes** :
   - compromission suspectée de la CMK ou d’un DEK en clair ;
   - changement d’alias / de CMK (nouveau `keyId` côté provider) ;
   - politique compliance exigeant un rewrap périodique sous matériel
     courant.
   Dans ces cas : déployer le nouveau `keyId` KMS comme courant, conserver
   l’accès unwrap à l’ancien id le temps du job `crypto.reencrypt_batch`,
   puis retirer l’ancien id une fois `done`.

---

## Ne pas faire

- Remplacer `AUTH_FIELD_ENCRYPTION_KEY` sans `PREVIOUS_KEYS` ni
  rechiffrement (données illisibles).
- Logger ou committer la matière des clés.
- Lancer le job de rechiffrement sur staging/prod sans runbook signé et
  base de secours.
