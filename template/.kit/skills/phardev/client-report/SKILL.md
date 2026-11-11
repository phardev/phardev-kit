---
name: client-report
description: "Rédige un point d'avancement hebdomadaire client en français, prose prête à envoyer (fait, en cours, jalons, attentes). Victor relit et envoie — l'agent n'envoie jamais. Sources : GitHub lecture seule + rétroplanning. Aucun secret, aucune donnée personnelle, aucun détail exploitable d'une faille. Ne pas pour le CR de session agent (start-issue / AGENTS-core) ni pour un post-incident (incident)."
---

# client-report

Compte rendu **hebdomadaire pour le client**, pas le CR technique de session.

## Rôle de l'agent

L'agent **rédige seulement**. **Victor relit et envoie.** Jamais d'envoi par l'agent (e-mail, Slack, portail client…).

## Sources (lecture seule)

- GitHub : issues / PR (titres, états, jalons) — **lecture seule**, aucune écriture.
- Rétroplanning / jalons du projet (docs ou issue épinglée).

## Contenu

Texte en **français**, en **prose**, prêt à coller dans un e-mail ou un message :

1. **Fait** cette semaine
2. **En cours**
3. **Jalons** (prochaine échéance, écart éventuel)
4. **Attentes côté client** (décisions, accès, contenus)

## Interdits

- Aucun secret, aucun token, aucune URL interne sensible
- Aucune **donnée personnelle** (noms d'utilisateurs finaux, e-mails, dossiers patients…)
- Aucun détail **exploitable** d'une faille de sécurité (parler de « correctif de sécurité en cours » si besoin, sans vecteur)
- Pas de jargon d'issue tracker brut (`ready-for-agent`, SHA…) sans traduction métier

## Pas ici

- Compte rendu agent (Fait / Testé / Pas fait / Questions) → fin de `start-issue` / AGENTS-core
- Post-incident client → skill `incident` (Lot 8)
