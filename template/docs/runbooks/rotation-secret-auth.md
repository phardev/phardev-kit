# Rotation de `BETTER_AUTH_SECRET`

Les secrets TOTP au repos sont chiffrés avec `BETTER_AUTH_SECRET`
(`totpUsesBetterAuthSecret` — écart ADR-0006). Une rotation du secret
rend **illisibles** les secrets TOTP existants : les utilisateurs 2FA
doivent se réenrôler.

Les codes de secours utilisent `AUTH_FIELD_ENCRYPTION_KEY` (clé maîtresse
KeyProvider : **32 octets aléatoires en base64**, sans dérivation) :
leur rotation est une procédure séparée — voir
[`rotation-cles.md`](./rotation-cles.md) (dual-key + job `crypto.reencrypt_batch`).

## Prérequis

- Fenêtre de maintenance acceptée (2FA indisponible pendant la transition).
- Accès ops à l’environnement (staging d’abord, puis prod).
- Canal de communication utilisateurs (e-mail / status page).

## Ordre des opérations

1. **Annoncer** : prévenir les utilisateurs 2FA qu’un réenrôlement sera
   requis après la fenêtre ; indiquer la durée estimée.
2. **Déployer le nouveau secret** dans le store de secrets (ne pas
   écraser l’ancien tant que le cutover n’est pas lancé).
3. **Cutover atomique** : basculer `BETTER_AUTH_SECRET` vers la nouvelle
   valeur et redémarrer les process auth.
4. **Invalider les sessions** : révoquer les sessions actives (ou laisser
   expirer idle / max) pour forcer une reconnexion.
5. **Réenrôlement 2FA** : pour chaque utilisateur avec
   `two_factor_enabled` :
   - désactiver la 2FA côté serveur (supprimer la ligne `auth.two_factor`,
     `two_factor_enabled = false`) **ou** fournir un flux « reset 2FA »
     ops ;
   - à la prochaine connexion, l’utilisateur réactive TOTP (nouvel
     appareil / QR) et reçoit de nouveaux codes de secours.
6. **Vérifier** : smoke login + TOTP sur un compte témoin ; confirmer
   qu’aucun secret chiffré avec l’ancien secret n’est encore requis.
7. **Retirer l’ancien secret** du store une fois la validation OK.

## Communication type

> Nous rotaterons la clé d’authentification le \<date\>. Si vous avez
> activé la double authentification, vous devrez la reconfigurer après
> reconnexion (nouveau QR code). Les codes de secours actuels ne seront
> plus valides.

## Ne pas faire

- Rotation sans communication préalable aux comptes 2FA.
- Rotation de `BETTER_AUTH_SECRET` en même temps que
  `AUTH_FIELD_ENCRYPTION_KEY` sans plan de double ré-chiffrement.
- Conserver l’ancien secret en prod après cutover validé.
