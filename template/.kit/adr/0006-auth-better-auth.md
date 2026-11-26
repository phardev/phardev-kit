# ADR-0006 — Authentification : Better Auth encapsulée

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Les deux failles critiques du projet audité antérieur étaient des failles d'auth (F-01, F-02). L’audit externe B recommande une brique standard (A01-2021-09). NextAuth v4 est en fin de vie (F-52) ; Auth.js est désormais maintenu par l'équipe Better Auth.

## Décision

- **Better Auth**, open source, données dans le Postgres du projet ; plugins organizations, 2FA ; web + Expo (Expo en v1.1).
- Encapsulée dans `packages/auth` : `core` et `apps/*` ne dépendent jamais de Better Auth directement.
- Socle verrouillé par le kit :
  - l'état de session (2FA validée, rôle, tenant) est relu **uniquement côté serveur**, jamais accepté du client ;
  - secret TOTP chiffré en base ;
  - limitation de débit et blocage après échecs sur login, reset et 2FA ;
  - politique de mots de passe + vérification contre les mots de passe fuités ;
  - journal des événements d'auth + alertes (échecs répétés, accès refusés) ;
  - un seul système d'utilisateurs.
- **Pas** de plugin `admin` Better Auth (routes d'impersonation / liste users / ban HTTP) — lockout login via table kit `auth.login_lockout`.

## Conséquences

- Victor opère l'auth (sauvegardes, mises à jour).
- Better Auth a rejoint Vercel (juillet 2026) : risque limité par l'encapsulation et la licence open source.

## Alternatives rejetées

- AWS Cognito : DX lourde, multi-tenant à construire.
- Clerk : données hors UE, coût par utilisateur actif, dépendance SaaS.

## Références

F-01, F-02, F-05, F-52, BE-02, BDD-31, BDD-33, BDD-34, A01-2021-09, A07-2021-02, A09-2021-01.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-12** — Lot 4c (`packages/auth`, Better Auth **1.7.21**). Écarts acceptés :
  - Cookies : préfixe `__Secure-` (pas `__Host-` — limitation BA) ; compensé par Secure + HttpOnly + SameSite=Lax + Path=/ + pas de Domain.
  - Codes de secours : chiffrés (AES-GCM `AUTH_FIELD_ENCRYPTION_KEY`), pas hash one-way (BA n'expose que encrypt/decrypt).
  - TOTP : chiffré avec `BETTER_AUTH_SECRET` (pas de hook clé dédiée propre) — `totpUsesBetterAuthSecret` ; rotation = réenrôlement, runbook `template/docs/runbooks/rotation-secret-auth.md`.
  - Session token en clair en base (BDD-34) : écart accepté, compensé par entropie élevée + idle 30 min / max 8 h + pas de `cookieCache` + schéma `auth` inaccessible au rôle `app`.
  - Identifiants de vérification : `storeIdentifier: "hashed"` quand supporté.
  - Invitations : expiration 48 h (configurable), usage unique, acceptation uniquement par utilisateur connecté au même e-mail.
  - Pas de blocage dédié sur le reset password : compensé par rate limit BA en base + tokens de vérification hashés (`storeIdentifier: "hashed"`) + expiration courte.
  - Ports `LeakedPasswordChecker` et `AuthEventSink` : interfaces + fake en test ; pas d'implémentation réelle en 4c (persistance audit / HIBP ou équivalent → 4d / Lot 6).
  - 2FA au niveau session : `session.two_factor_verified_at` posé uniquement après challenge serveur (TOTP / backup) ; `rolesRequiring2fa` exigent cette date, pas seulement `user.twoFactorEnabled`. `allowTrustedDevice` = false par défaut.
- **2026-11-12** — Lot 4d : codes de secours via `KeyProvider` (enveloppe AES-GCM, clé maîtresse 32 octets base64 dans `AUTH_FIELD_ENCRYPTION_KEY`, AAD champ) ; `createAuditAuthEventSink` persiste dans `audit.audit_log` (`userId` ou empreinte HMAC — jamais d'e-mail). **Écart maintenu** : secret TOTP toujours chiffré par Better Auth (`totpUsesBetterAuthSecret`). `LeakedPasswordChecker` réel → Lot 6.
- **2026-11-17** — Lot 6 : `LeakedPasswordChecker` = HIBP k-anonymity (préfixe SHA-1 5 caractères uniquement) via `@repo/integrations/hibp`, branché dans `createAppAuth`. **Timeout HIBP → fail-open** (mot de passe accepté) + log d'avertissement `hibp_timeout_allow` — pas de blocage signup/reset si HIBP est injoignable. Désactivation : `HIBP_ENABLED=0`. `EmailSender` = SES v2 (`@repo/integrations/ses`) lorsque `SES_FROM_EMAIL` + région sont définis.
- **2026-11-20** — `resolveSessionRole` optionnel (issue #70 / kit-proposal 009) : après membership, avant `mintVerifiedSession`. Hook : `{ userId, orgId, membershipRole, readRoleColumn }`. Lecture sous **`auth_svc`** (`NOBYPASSRLS`) via identifiants postgres.js (pas d'`unsafe`) dans une tx `set_config('app.role_lookup_org', …)`. Policy FORCE RLS : `org_id = current_setting('app.role_lookup_org')` — pas `USING (true)`. Fail-closed : throw / undefined / null / `""` / rôle ∉ `appRoles` → `SESSION_ROLE_UNRESOLVED` → `null` + journal + `audit_log` denied. Sans hook → inchangé. F-02 intact.
- **2026-11-25** — `login_lockout` (#97 / kit-proposal 023) : clé = empreinte HMAC `subject_fingerprint` (`BETTER_AUTH_SECRET`, jamais d’e-mail en clair). **TTL / rétention** des lignes = `AuthKitConfig.lockoutDurationSeconds` (même valeur que la fenêtre `locked_until` après seuil). Purge : `purgeStaleLoginLockouts` — DELETE des lignes dont `updated_at` est plus vieux que ce TTL **et** qui ne sont plus activement verrouillées (`locked_until` NULL ou expiré). À planifier en worker / cron (pas à chaque requête). Incrément concurrent via UPSERT atomique.
