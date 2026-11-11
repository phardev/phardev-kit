---
name: prod-ready
description: "Checklist bloquante de première mise en production (KIT-0023) : MFA, réseau, sauvegardes, CloudTrail, gouvernance. Scripts AWS en lecture seule sous .kit/scripts/prod-ready/ (testés au Lot 8). À utiliser avant le 1er déploiement prod ou revue hebdo. Ne pas pour pré-audit de jalon (pre-audit) ni incident (incident). Aucune écriture AWS."
---

# prod-ready

Checklist **bloquante** pour la première release, revérifiable chaque semaine (KIT-0023).

## Règles absolues

- **Lecture seule** : les scripts utilisent l'AWS CLI en `describe` / `get` / `list` uniquement. **Aucune** commande qui crée, modifie ou supprime.
- Ne jamais se connecter à la base de prod (même en lecture) depuis un agent — accès humain via SSM + rôle `lecture` journalisé seulement.
- Ne jamais déployer depuis ce skill (KIT-0009, KIT-0017).

## Checklist (toutes obligatoires)

### Comptes

- [ ] MFA partout (y compris root ; MFA matérielle pour root)
- [ ] Aucun utilisateur IAM humain avec clés longues durée (SSO / rôles)
- [ ] Aucune clé d'accès longue durée active inutile

### Réseau

- [ ] Aucun port admin public hors load balancer / CloudFront
- [ ] Base en sous-réseau privé (pas d'`PubliclyAccessible`)
- [ ] IMDSv2 forcé sur les instances

### Données

- [ ] Sauvegardes ≥ 14 jours
- [ ] Test de restauration < 30 jours (preuve humaine)
- [ ] Chiffrement au repos (RDS / EBS / S3)

### Surveillance

- [ ] CloudTrail actif
- [ ] Alertes 🔴 / 🟡 configurées
- [ ] Sentry (ou équivalent) branché
- [ ] Sonde externe périodique

### Gouvernance

- [ ] Domaine au nom du propriétaire du projet
- [ ] Liste des accès à jour
- [ ] Contacts incident du client documentés

## Scripts (lecture seule)

Répertoire : `.kit/scripts/prod-ready/`.

| Script | Contrôle |
|---|---|
| `check-iam-mfa.sh` | utilisateurs IAM sans MFA |
| `check-no-long-lived-keys.sh` | clés d'accès actives |
| `check-iam-least-privilege.sh` | politiques AdministratorAccess larges |
| `check-password-policy.sh` | politique de mots de passe IAM |
| `check-sg-ssh.sh` | SSH / 22 ouvert sur `0.0.0.0/0` |
| `check-rds-private.sh` | RDS public |
| `check-rds-backup.sh` | rétention sauvegardes |
| `check-imdsv2.sh` | IMDSv2 |
| `check-ebs-encryption.sh` | volumes non chiffrés |
| `check-vpc.sh` | flow logs / sous-réseaux |
| `check-s3.sh` | Block Public Access |
| `check-monitoring.sh` | CloudTrail / alarmes |

Exécution typique (compte staging ou prod, credentials déjà configurés par Victor) :

```bash
for s in .kit/scripts/prod-ready/check-*.sh; do bash "$s" || echo "FAIL $s"; done
```

Les scripts sont **testés au Lot 8** (harnais + compte sandbox). En Lot 3 : présence + shebang + refus d'options d'écriture.

## Sortie (obligatoire)

```markdown
## Prod-ready — <environnement>

### Verdict
PASS | FAIL

### Échecs
- <item checklist ou script> — preuve

### Preuves OK
- <item> — commande / sortie résumée (sans secret)
```

Échec d'un seul item bloquant → **FAIL** : pas de première mise en prod.

## Pas ici

- Grille jalon → `pre-audit`
- Runbook incident → `incident` / `runbook` (Lot 8)
