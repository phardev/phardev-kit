# ADR-0006 — Authentification : Better Auth encapsulée

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Les deux failles critiques du projet audité antérieur étaient des failles d'auth (F-01, F-02). L’audit externe B recommande une brique standard (A01-2021-09). NextAuth v4 est en fin de vie (F-52) ; Auth.js est désormais maintenu par l'équipe Better Auth.

## Décision

- **Better Auth**, open source, données dans le Postgres du projet ; plugins organizations, 2FA, admin ; web + Expo.
- Encapsulée dans `packages/auth` : `core` et `apps/*` ne dépendent jamais de Better Auth directement.
- Socle verrouillé par le kit :
  - l'état de session (2FA validée, rôle, tenant) est relu **uniquement côté serveur**, jamais accepté du client ;
  - secret TOTP chiffré en base ;
  - limitation de débit et blocage après échecs sur login, reset et 2FA ;
  - politique de mots de passe + vérification contre les mots de passe fuités ;
  - journal des événements d'auth + alertes (échecs répétés, accès refusés) ;
  - un seul système d'utilisateurs.

## Conséquences

- Victor opère l'auth (sauvegardes, mises à jour).
- Better Auth a rejoint Vercel (juillet 2026) : risque limité par l'encapsulation et la licence open source.

## Alternatives rejetées

- AWS Cognito : DX lourde, multi-tenant à construire.
- Clerk : données hors UE, coût par utilisateur actif, dépendance SaaS.

## Références

F-01, F-02, F-05, F-52, BE-02, BDD-31, BDD-33, A01-2021-09, A07-2021-02, A09-2021-01.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
