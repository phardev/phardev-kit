# CONTEXT — phardev-kit

Vocabulaire partagé entre Victor, les agents et les relecteurs. Un terme utilisé dans un ADR, un PRD, une issue ou un skill a le sens défini ici.

| Terme | Définition |
|---|---|
| **Kit** | Le repo `phardev-kit` : méthode, presets, skills, CI, grille de pré-audit. Source de vérité, versionnée en semver. |
| **Projet** | Un repo généré depuis le kit par `copier copy`. Un projet client = un repo (ADR-0001). |
| **Preset** | Ensemble cohérent de fichiers du kit pour un type d'app : `web`, `api`, `worker`, `mobile`, `site-public`. |
| **Fichier kit** | Fichier appartenant au kit, verrouillé dans le projet (`.kit/`, workflows de référence, linters, harnais, `packages/auth`, socle de `core`). |
| **Fichier projet** | Fichier propre au projet, libre (`AGENTS.local.md`, `docs/`, métier, apps). |
| **Point d'extension** | Paramètre de `kit.config.ts` qui adapte le kit sans le modifier. |
| **Évolution spécifique** | Changement qui ne concerne qu'un projet (contient un mot du métier). Reste dans le projet. |
| **Évolution structurelle** | Changement souhaité dès le jour 1 du prochain projet. Passe par une kit-proposal. |
| **Kit-proposal** | Fiche `docs/kit-proposals/NNN.md` + issue dans `phardev-kit` décrivant une évolution structurelle. |
| **Récolte kit** | Rituel hebdomadaire (vendredi, 30 min) qui intègre les kit-proposals dans le kit et publie une version. |
| **Hosting** | Mode d'hébergement : `client` (compte AWS au nom du client) ou `phardev` (Organization Phardev). |
| **Core** | `packages/core` : règles métier et d'autorisation pures. Toute entrée passe par lui. |
| **Porte d'entrée** | Une app (`web`, `api`, `worker`, `mobile`) qui reçoit une demande et appelle `core`. |
| **Action** | Opération métier déclarée par `defineAction`, avec une permission obligatoire. |
| **Matrice** | Tableau actions × rôles → autorisé / refusé, testé exhaustivement. |
| **Tenant / org** | Organisation propriétaire des données (groupement, labo, pharmacie, agence…), identifiée par `org_id`. |
| **Classe de donnée** | `public`, `interne`, `confidentiel`, `personnel`, `sensible` (ADR-0008). |
| **Niveau de risque** | 🟢 faible / 🟡 normal / 🔴 sensible, calculé à partir des fichiers modifiés (ADR-0019). |
| **Jalon** | Étape du rétroplanning client ; franchi seulement après pré-audit sans critique ni élevé. |
| **Pré-audit** | Déroulé de la grille + revue par un modèle externe + rapport (ADR-0025). |
| **Référence** | Existant figé (prototype, démo, docs client) dans `docs/reference/`, cible visuelle et comportementale, jamais source de code (ADR-0024). |
| **Base jetable** | Postgres local de test ou de CI, recréé à volonté. Seul endroit où un agent applique des migrations. |
| **Base modèle** | Base de test migrée et seedée une fois, clonée par `TEMPLATE` pour chaque worker de test. |
| **Seed volume réel** | Jeu de données de taille réaliste pour mesurer la perf (ADR-0016). |
| **Outbox** | Table où `core` écrit les appels sortants dans la même transaction que l'action ; un worker les envoie (ADR-0022). |
| **Fake** | Implémentation de test d'une intégration externe, utilisée en CI à la place du vrai service. |
