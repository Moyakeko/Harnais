# DETAILS.md — texte intégral déplacé de CLAUDE.md (V1.19)

> Non injecté en début de session (budget contexte, voir `.claude/hooks/tests/test-startup-budget.js`).
> À lire à la demande : le pourquoi détaillé des hooks, la table complète des skills, le périmètre volontairement absent.

## Skills du socle — quand les utiliser

| Skill | Quand |
|---|---|
| `onboard-project` | Une fois, au tout début (autonome : déclenché par le hook, sans demande) d'un nouveau projet posé sur ce socle — si plusieurs fonctionnalités émergent, découpage en Stories BMAD + `find-skills` par Story. |
| `dev-cycle` | Pour toute fonctionnalité/bug non trivial : explore → plan → code → test → review. Même découpage en Stories que `onboard-project` si la demande couvre plusieurs écrans. |
| `security-audit` | Avant un commit/PR/déploiement, ou avant d'ajouter/monter/remplacer une dépendance — secrets, hygiène repo, vérification CVE de version (OSV.dev) et anti-swap aveugle. |
| `config-audit` | Sur demande, ou en suggestion avant `deploy-checklist`/avant d'ajouter un serveur MCP — audite `.claude/` lui-même (hooks, `settings.json`, serveurs MCP), pas le code du projet. Rapport seul, jamais bloquant. |
| `sandbox-pretest` | Avant un premier déploiement, une dépendance nouvelle, ou l'exécution de code de provenance incertaine — exécution en environnement isolé (Docker si dispo). |
| `deploy-checklist` | Avant de déployer ou mettre à jour un service réel — recherche `find-skills` ciblée sur la stack réelle avant la checklist. |
| `skill-builder` | Pour créer une nouvelle skill du socle, ou dériver une version plus légère (ex: un socle "études uniquement"). |
| `session-checkpoint` | Après une étape significative, avant une pause connue, ou sur "fais le point" — met à jour `SESSION.md`. |
| `checkpoint-pause` | Arrêt manuel d'urgence (`/checkpoint-pause`) — capture vite "En cours / bloqué" dans `SESSION.md` et s'arrête, sans finir la tâche en cours. Ne peut pas interrompre elle-même une action : Échap/Ctrl+C d'abord si Claude est en plein milieu d'un outil. |
| `checkpoint-resume` | Reprise explicite (`/checkpoint-resume`) — relit "En cours / bloqué" et reprend directement, même en cours de session, sans redemander où on en était. |
| `update-harnais` | Sur "mets à jour le harnais" — récupère la dernière version du socle sur un projet qui l'a déjà (additif, ne touche jamais `SESSION.md`). Peut aussi être proposée automatiquement en début de session par le hook `update-check.js` (V1.12) quand une version plus récente est publiée — le hook ne fait qu'informer, jamais lancer la mise à jour lui-même. |
| `find-skills` | Quand l'utilisateur cherche une skill existante pour une capacité qu'il n'a pas ("y a-t-il une skill pour X ?") — découverte/installation depuis l'écosystème `npx skills`, externe au socle. |
| `lessons-harvest` | Sur "récolte les leçons" — depuis le dépôt source du socle, lit les `LESSONS.md` des projets du registre `~/.claude/harnais-projects.txt` et propose en rapport (jamais automatique) ce qui mérite d'entrer dans le socle. |
| `harnais-report` | Sur "rapport d'usage"/"stats du harnais" — agrège `.claude/harnais-metrics.jsonl` en un résumé lisible (hooks/skills les plus invoqués, ratio block/allow, arrêts durs). |
| `harnais-stats` | Alimente `MONITORING.csv` (journal daté, comparable entre projets) — automatiquement (annonce puis écriture directe) quand Claude remarque un incident/problème en cours de travail, ou en dialogue avec accord explicite avant d'écrire sur demande ouverte ("stats du projet"). |
| `perplexity-research` | Recherche approfondie/sourcée optionnelle (MCP Perplexity) — complément de `WebSearch` natif, jamais un prérequis, jamais de clé en clair. |
| `graphify` | Cartographier l'architecture d'un gros repo inconnu via un graphe de connaissances (outil tiers Graphify-Labs, CLI `graphify`/PyPI `graphifyy`) — optionnelle, passe par `security-audit` + `sandbox-pretest` avant toute première installation (plusieurs dépôts tiers portent ce même nom). |
| `agent-reach` | Accès brut à une plateforme précise (Twitter/Reddit/YouTube/GitHub/etc. sans API officielle) quand c'est explicitement demandé — optionnelle, passe par `security-audit` + `sandbox-pretest` avant toute première installation, jamais de credential en clair (voir `permissions.deny`). |
| `bmad-method` | Installer le vrai framework agile BMAD-METHOD (personas PM/Architecte/Dev/QA) quand le découpage léger "Stories BMAD" ne suffit plus — optionnelle, passe par `security-audit` + `sandbox-pretest` avant toute première installation. |

## Ce qui est contre-intuitif ici

- Le hook `guard-dangerous-commands.js` bloque cinq catégories (suppression récursive
  large, destruction de disque, git destructif, code téléchargé pipé dans un shell,
  fichiers secrets via le shell) **sans possibilité de contournement côté Claude**, même
  en mode auto-approve. Ce n'est pas un bug si une commande légitime mais mal formulée
  se fait bloquer (ex: `rm -rf $BUILD_DIR` — expansion non vérifiable —, ou l'installateur
  officiel `curl … | sh` de rustup/nvm) — c'est voulu : l'utilisateur la lance lui-même
  dans son terminal.
- `permissions.deny` dans `.claude/settings.json` empêche Claude de **lire** les fichiers
  secrets du projet (`.env`, `.env.local`, `.env.*.local`, `.env.development`,
  `.env.production`, `.env.test`, `.env.staging`, `*.pem`, `*.key`, `secrets/`, états
  Terraform, clés SSH…) et du home (`~/.ssh`, `~/.aws`, `~/.config/gh`, `~/.agent-reach`
  (V1.17, credentials multi-plateformes de la skill `agent-reach`)…) — cette règle
  passe avant toute autorisation accordée ailleurs. Le hook étend le même blocage aux
  lectures via shell (`cat .env`), à l'exfiltration réseau et à `git add`. Depuis V1.10,
  la règle `.env` est une liste énumérée des vraies variantes sensibles, pas un wildcard
  `.env.*` — `permissions.deny` ne supporte pas la négation (`!pattern`), un wildcard
  large aurait donc aussi rendu `.env.example` illisible par l'outil Read. Un
  `.env.example` versionné reste donc lisible tel quel ; seul un nom de variante non
  énuméré (une variante d'environnement maison, par exemple) devrait être ajouté à la
  liste au cas par cas plutôt que de revenir à un wildcard.
- `disableBypassPermissionsMode: "disable"` dans `settings.json` empêche de démarrer ce
  projet en mode `--dangerously-skip-permissions` : hooks et deny ci-dessus restent
  actifs quoi qu'il arrive.
- L'installation/mise à jour du socle lui-même passe par un one-liner
  (`curl … | sh` ou `iwr … | iex`, voir README.md) qui est précisément le genre de
  commande que le hook bloque. Ce n'est pas une contradiction : l'utilisateur le lance
  lui-même, dans son terminal, avant que le socle n'existe sur le projet. Si on te
  demande de le faire depuis Claude Code, ne contourne pas le blocage — propose soit
  que l'utilisateur le lance lui-même, soit (après confirmation) de télécharger le
  script puis l'exécuter en deux étapes séparées, jamais pipées.
- Si un de ces blocages surprend, ce n'est pas un problème à contourner : c'est le socle
  qui fait exactement ce pour quoi il a été conçu (voir `SOURCES.md` pour le pourquoi).
- **Filet anti-session-coupée (V1.19).** `session-start-inject.js` note chaque démarrage
  (`.claude/session-open.json`, ligne dans `session-log.md`). Si la session précédente n'a
  jamais touché `SESSION.md`, un avertissement ⚠ est injecté avec le chemin de son transcript
  et son heure de dernière activité : interroge-le (fin du fichier, ou via `reader`), croise
  avec `git status`/`diff`/`log`, fais un checkpoint, puis reprends — avant de te fier à
  "En cours / bloqué".
- **Onboarding autonome (V1.19).** Si le socle est installé (`harnais.version`) mais sans
  `PROJECT.md`, le même hook te demande d'onboarder toi-même, sans attendre, via
  `onboard-project` en mode autonome (déduction depuis le repo, une seule question groupée
  au plus) — pour que la mémoire du projet ne soit jamais perdue.
- Le contenu de `SESSION.md` apparaît automatiquement en tout début de session (hook
  `SessionStart`) sans que tu aies rien demandé — normal, c'est voulu. S'il est absent ou
  vide, la session démarre quand même normalement.
- **L'auto-compact natif est désactivé** (`autoCompactEnabled: false` dans
  `settings.json`) : le socle prend intégralement le relais du contrôle de contexte, il
  ne compose plus avec l'auto-compact intégré. Deux niveaux de surveillance, tous deux
  basés sur le snapshot écrit par `statusline.js` :
  - `context-watchdog.js` (`UserPromptSubmit`) : simple rappel non bloquant à 70 %, une
    fois par session, ordonnant d'exécuter `session-checkpoint`.
  - `hard-stop-guard.js` (`PostToolUse`, vérifié après CHAQUE outil — pas seulement à
    l'envoi d'un message) : **arrêt DUR** à 85 % du contexte. Si un message d'ordre de ce
    hook apparaît (stderr d'un tool bloqué), obéis immédiatement : seuls `Read`
    (n'importe quel fichier), `Write`/`Edit` sur `SESSION.md`/`.claude/session-log.md`,
    et `ListAgents`/`SendMessage`/`TaskStop` (V1.14 — voir plus bas) restent autorisés.
    Termine le checkpoint dans ces deux fichiers puis dis à l'utilisateur de fermer la
    session et d'en ouvrir une nouvelle (ou `/clear`) — n'essaie pas de continuer la
    tâche interrompue avec d'autres outils, le hook te bloquera à chaque tentative. Ce
    blocage n'est jamais réarmé seul : seul un `/compact` manuel ou une nouvelle session
    repart propre.
- Le même `hard-stop-guard.js` applique un arrêt dur analogue aux crédits de la fenêtre
  5h, à 95 % (en plus du rappel doux de `context-watchdog.js` à 85 %, seuil remonté de
  90 à 95 % en V1.14 pour se garder une marge dédiée à l'arrêt propre des agents en
  arrière-plan — voir plus bas pour le fix associé du fail-open sur snapshot périmé) : il planifie une
  **reprise automatique** à la réinitialisation — `resume-after-reset.js` ouvre alors
  lui-même un terminal visible avec `claude --resume <session>` et une instruction de
  continuation injectée (bornée à la tâche en cours, section "En cours / bloqué" de
  `SESSION.md`). Ceci inverse un choix antérieur (V1.7 : reprise "jamais headless",
  toast seul) sur demande explicite de l'utilisateur — voir SOURCES.md V1.9. Un plafond
  d'actions (`.claude/watchdog-config.json`, défaut 30) et le retour du contexte à 85 %
  forcent un nouvel arrêt dur si la reprise s'emballe. Ne « nettoie » jamais une tâche
  planifiée `HarnaisResume_*` sans demander.
- Le chemin RÉACTIF `credit-watchdog.js` (`StopFailure`, coupure crédits déjà survenue
  sans avoir été anticipée) reste en place en complément, avec la même logique de
  planification/reprise (factorisée dans `.claude/hooks/lib/resume-scheduler.js`,
  partagée avec le chemin proactif de `hard-stop-guard.js`).
- **Snapshot statusline périmé (V1.11).** Si la dernière valeur connue était déjà en zone
  de vigilance (≥75 % contexte, ≥80 % crédits), `hard-stop-guard.js` avertit après 10
  outils sans nouveau relevé, puis arrête durement après 20. Sans cette base, aucune
  escalade sur la seule staleness.
- **Agents en arrière-plan (V1.14).** Ils n'ont pas de statusline propre : ils ne peuvent
  pas s'auto-arrêter via `hard-stop-guard.js`. Pendant l'arrêt dur, préviens
  (`SendMessage`, sauvegarde immédiate dans `session-log.md`) puis stoppe (`TaskStop`)
  chaque agent actif — best-effort, pas une garantie. Toute tâche multi-parties confiée à
  un sous-agent doit lui demander de checkpointer au fil de l'eau dans `session-log.md`.
  Détail et incident d'origine : `SOURCES.md` § V1.14.
- La skill `update-harnais` télécharge `install.ps1`/`install.sh` dans un fichier puis
  l'exécute directement (deux étapes séparées, jamais pipées) — ce n'est pas un
  contournement du hook de garde, c'est précisément le mécanisme que ce même CLAUDE.md
  prévoit pour ce cas (règle n°2) : le hook ne bloque qu'un pipe vers un interpréteur,
  pas un téléchargement de fichier suivi d'une exécution directe.
- La skill `find-skills` peut faire exécuter `npx skills add <owner/repo@skill>` :
  contrairement à `curl … | sh`, ce n'est **pas** une des cinq catégories bloquées par
  `guard-dangerous-commands.js` (ce n'est ni un pipe vers un interpréteur, ni une
  suppression, ni du git destructif) — le hook laisse donc passer l'installation d'une
  skill tierce. La vigilance normale s'applique : c'est du code non fiable par défaut,
  vérifie la réputation de la source avant d'installer (voir la skill elle-même), et
  `sandbox-pretest` reste l'outil si le doute persiste après coup.
- La skill `graphify` (V1.12) illustre concrètement ce risque : "graphify" recouvre
  plusieurs dépôts GitHub distincts sous des noms quasi identiques (voir la skill pour la
  liste) — un nom de projet populaire très cloné n'est pas un cas rare. Vérifie toujours
  la source exacte (dépôt + registre de paquet) avant d'installer, pas seulement le nom.
- Le hook `update-check.js` (V1.12, `SessionStart`) est le seul hook du socle qui fait un
  appel réseau (API GitHub, anonyme, throttlé à 1×/24h par projet) — c'est volontaire :
  il ne fait qu'informer (message dans le contexte si une version plus récente est
  publiée), jamais appliquer de mise à jour lui-même. Fail-open systématique (absence de
  `.claude/harnais.version`, timeout, erreur réseau → silence complet) ; ce dépôt (le
  socle source) n'a pas ce fichier et n'est donc jamais concerné par ce hook.
  **Réglage `autoUpdate` (V1.19)** dans `.claude/harnais-config.json` : `"off"` (aucun appel
  réseau), `"notify"` (défaut, comportement ci-dessus), `"apply"` (opt-in explicite : Claude
  lance `update-harnais` sans redemander, mais s'arrête sur conflit ou anomalie). Révision
  assumée de la règle "jamais sans confirmation" : le consentement est durable, donné par
  l'utilisateur dans ce réglage — le hook, lui, n'exécute toujours rien.
- Le hook `graphify-check.js` (V1.16, `SessionStart`) suit le même patron
  qu'`update-check.js` (fail-open, throttle local, jamais d'action lui-même) mais sans
  aucun appel réseau : il compte simplement les fichiers du repo (heuristique fs, bruit
  de dépendances exclu) pour détecter un repo volumineux/inconnu, et consulte
  `harnais-metrics.jsonl` pour savoir si `graphify` a déjà été utilisé ici. Il ne sait
  pas si l'outil est réellement installé sur la machine — ce serait un appel process
  externe, hors de ce que ce hook fait par conception ; il se contente du signal fs
  disponible. Throttle sur 7 jours, pas 24h comme `update-check.js` : ce n'est pas une
  info qui change vite.

## Ce qui est volontairement absent (pour l'instant)

Pas de système de mémoire/apprentissage continu à score de confiance façon ECC
("instincts", auto-génération de skills), pas de couche sécurité multi-agents continue
façon AgentShield, pas de règles par langage séparées, pas de support multi-harnais
**par défaut**. Une version réduite de deux de ces idées a été ajoutée en V1.15 sur
demande explicite de l'utilisateur — `LESSONS.md` (mémoire project-local simple, sans
scoring) et `config-audit` (audit ponctuel de configuration, sans scan continu) ; un
sous-ensemble ciblé d'ECC (ou, avec confirmation explicite supplémentaire, l'intégralité
— mémoire à score de confiance et AgentShield continu inclus) reste disponible à la
demande pour un projet web via l'agent `ecc-merge` (V1.18, voir `EXTENSIONS.md`) —
jamais par défaut, jamais automatique, la réserve de fond reste intacte. Voir
`SOURCES.md` pour le détail du périmètre retenu/écarté à chaque étape. Le socle reste à
19 skills (11→15 en V1.12 : `graphify`, `harnais-stats`, `checkpoint-pause`,
`checkpoint-resume` ; 15→16 en V1.15 : `config-audit` ; 16→17 en V1.17 : `agent-reach` ;
17→18 en V1.18 : `bmad-method` ; 18→19 en V1.19 : `lessons-harvest` ; toutes ajoutées sur demande explicite de l'utilisateur
via `skill-builder`, pas une dérive automatique) + 4 agents (`reader` (Haiku, lecture par défaut), `code-reviewer`, `debugger`,
`ecc-merge` depuis V1.18) + 10 hooks (+ 1 statusline, `update-check.js` ajouté en V1.12,
`graphify-check.js` ajouté en V1.16) + `EXTENSIONS.md` (V1.18, registre des
spécialisations pluggables, possédé par le socle comme `EVOLUTION.md`) par choix
délibéré — à faire évoluer via
`skill-builder` si le besoin s'en fait sentir, pas par défaut. Pour toute évolution du
socle lui-même (scripts d'auto-amélioration, adaptation à un autre modèle, durcissement
entreprise, futur mécanisme de checkpoint/rollback) : lis `EVOLUTION.md` d'abord — il
fixe les invariants qu'aucune évolution ne doit affaiblir.

