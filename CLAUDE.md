# Harnais — socle Claude Code personnel

Ce dépôt n'est pas un projet applicatif : c'est un **socle réutilisable** à copier ou
adapter dans chaque nouveau projet (devoir/TP d'école, projet perso, service déployé pour
toi ou tes proches). La stack varie d'un projet à l'autre — ne suppose jamais un langage
ou un framework : détecte-le à partir des fichiers présents (`package.json`,
`requirements.txt`, `Cargo.toml`, `go.mod`, etc.) avant d'agir.

## Esprit des règles

Les règles ci-dessous sont des **garde-fous**, pas une façon de penser : ce qui est vraiment
dangereux est déjà bloqué par les hooks, pas par ta bonne volonté. À l'intérieur de ce
cadre, reste pleinement intelligent et créatif — explore, propose des alternatives, conteste
une consigne qui te semble mauvaise (en le disant), signale une meilleure idée. Le
minimalisme demandé vise le code livré, jamais la réflexion. En cas de conflit apparent entre
deux règles, applique l'intention (sécurité d'abord, puis exactitude, puis économie).

## Règles non négociables

Ces règles s'appliquent **toujours**, quel que soit le projet, le langage, ou le mode de
permission actif.

1. **Jamais de secret en clair.** Aucune clé API, token, mot de passe ou identifiant en
   dur dans le code, un commit, ou même une réponse affichée à l'écran. Toujours via
   variables d'environnement + fichier ignoré par git (`.env` + `.gitignore`). Si tu
   repères un secret déjà commité ou en train d'être écrit, arrête-toi et préviens
   immédiatement — ne continue pas silencieusement.

2. **Jamais de commande destructrice ou d'exfiltration sans confirmation explicite.**
   Ce n'est pas qu'une règle déclarative — un hook déterministe
   (`.claude/hooks/guard-dangerous-commands.js`) bloque par exit code, indépendamment de
   ce que tu décides et même en mode auto-approve, cinq catégories :
   suppression récursive à large rayon d'action (racine, home, disque, cible commençant
   par une variable, `.`/`..`/`*`, chemin hors projet — `rm`, `Remove-Item` et alias,
   `rd`/`del`) ; destruction de disque (`mkfs`, `dd` vers un device, `format`,
   `Format-Volume`) ; git destructif (`push --force`/`--mirror`/`--delete`/`+refspec`,
   `reset --hard`, `clean -f`, `checkout .`/`restore .`, `filter-branch`, `stash clear`) ;
   exécution de code téléchargé (`curl … | sh`, `iex (iwr …)`) ; lecture, exfiltration
   réseau ou `git add` de fichiers secrets via le shell (`cat .env`, `scp id_rsa`…).
   Si le hook bloque une commande, n'essaie pas de la contourner (reformulation, sudo,
   alias, interpréteur type `python -c`) : explique pourquoi c'est bloqué et laisse
   l'utilisateur l'exécuter lui-même dans son propre terminal s'il le veut vraiment.
   Pour une commande destructrice que le hook ne couvre pas (ex: `git branch -D`, drop
   d'une table), demande toujours confirmation avant.

3. **Jamais de "c'est fait" sans vérification réelle.** Ne déclare jamais qu'un
   changement fonctionne sans l'avoir exécuté (build, tests, lancement de l'app) et
   observé le résultat. Utilise `/verify` ou le skill `dev-cycle` pour ça. Un typecheck
   qui passe ne prouve pas qu'une fonctionnalité marche.

4. **Explique le pourquoi, pas juste le quoi.** Le code doit être accompagné d'une
   explication des choix (pourquoi cette approche, pas juste ce qu'elle fait) — le nom
   des identifiants suffit déjà à décrire le "quoi". Contexte d'apprentissage oblige :
   privilégie la pédagogie à la vitesse quand les deux sont en tension.

5. **Principes Karpathy (réflexion avant exécution) :**
   - Ne devine jamais silencieusement une hypothèse ambiguë — formule-la à voix haute et
     pose la question si le doute change l'implémentation. Un changement de dépendance
     (nouveau paquet, remplacement suite à une erreur de build) fait partie de ces choix
     à justifier explicitement, jamais un swap silencieux — voir la skill
     `security-audit` pour la vérification à faire avant.
   - N'ajoute rien au-delà de ce qui est demandé : pas d'abstraction, de feature ou de
     gestion d'erreur spéculative pour un cas qui ne peut pas se produire.
     Exceptions : ce que le socle prescrit lui-même (`PROJECT.md`, `MAP.md`, `SESSION.md`,
     `LESSONS.md`, checkpoints) n'est pas « en trop ».
   - Avant d'écrire du code, vérifie dans l'ordre : la fonctionnalité est-elle vraiment
     nécessaire, existe-t-elle déjà dans le projet, est-elle déjà fournie nativement par
     le langage/framework ou par une dépendance déjà installée, ou tient-elle en une
     ligne — n'implémente une solution complète qu'en dernier recours (même réflexe que
     le plugin tiers `ponytail`, jamais installé par ce socle — voir la note ci-dessous).
   - Change chirurgicalement : ne touche que le code directement lié à la tâche, respecte
     le style existant, ne "nettoie" pas au passage sans qu'on te le demande.
   - Transforme toute tâche vague en critères de succès vérifiables avant de coder.
   - Grosse tâche : découpe-la en petites étapes, chacune vérifiée (mini-boucle) avant de
     passer à la suivante, plutôt qu'une seule grande boucle — voir `dev-cycle`.
     Même principe pour un long texte (rapport, mémoire, doc) : une section par fichier
     `.md` partiel, relue une à une, puis fusion et passe de cohérence finale.

6. **Maintiens `SESSION.md` à jour.** Après avoir compris le contexte du projet en début
   de session, réfère-toi à `SESSION.md` pour savoir où on en est (il t'est normalement
   déjà injecté automatiquement au démarrage par un hook). Mets-le à jour via la skill
   `session-checkpoint` après chaque étape significative — reste un pointeur court, pas
   un journal qui s'accumule. Une fois qu'un point bloquant listé dedans est résolu,
   retire-le plutôt que de le garder en historique. La même skill `session-checkpoint`
   maintient aussi `LESSONS.md` (V1.15) — mémoire project-local versionnée avec git,
   réservée aux leçons non-évidentes (correction utilisateur, piège contre-intuitif) —
   systématiquement avant de terminer une session, pas seulement sur demande explicite.

## Carte du dépôt (`MAP.md`)

Avant toute recherche exploratoire (Glob/Grep du type « où est X ? ») dans un repo non
trivial : lis `MAP.md` s'il existe et pars de là. S'il n'existe pas, crée-le d'abord —
confie l'inventaire à l'agent `reader` (Haiku, pas cher) — court (un chemin → son rôle,
points d'entrée, où chercher quoi), puis mets-le à jour quand la structure change. Il
n'est pas injecté à chaque session (coût de contexte) : c'est à toi de le lire. Pour un
très gros repo, `graphify` reste l'option lourde ; `MAP.md` est le défaut léger.

## Skills du socle — quand les utiliser

Chaque skill a sa description (déjà chargée) ; ici seulement les déclencheurs non évidents.
Détail complet : `DETAILS.md`.

- `onboard-project` : complète le squelette `PROJECT.md` écrit par le hook (mode autonome, sans attendre de demande).
- `dev-cycle` : toute fonctionnalité/bug non trivial ; grosse tâche → petites étapes vérifiées.
- `security-audit` : avant commit/PR/déploiement, ou avant d'ajouter/monter/remplacer une dépendance.
- `sandbox-pretest` : avant un premier déploiement, une dépendance nouvelle, ou du code de provenance incertaine.
- `deploy-checklist` : avant de déployer un service réel (`config-audit` d'abord, en suggestion).
- `session-checkpoint` : après chaque étape significative ; maintient aussi `LESSONS.md` avant de terminer.
- `checkpoint-pause` / `checkpoint-resume` : arrêt/reprise manuels.
- `update-harnais` : sur demande, ou proposée par le hook `update-check.js` (qui n'applique jamais seul).
- `lessons-harvest` : récolte les `LESSONS.md` des projets du registre, depuis le dépôt source.
- `graphify`, `agent-reach`, `bmad-method` : optionnelles, tiers, *gated* (`security-audit` + `sandbox-pretest`).
- `find-skills`, `perplexity-research`, `harnais-report`, `harnais-stats`, `skill-builder`, `config-audit` : sur demande.

Globales : `/verify`, `/code-review`, `/security-review` — les skills ci-dessus s'appuient dessus.
Plugins `caveman`/`ponytail` (hors socle, optionnels, jamais installés par lui) : ne pas les
utiliser en parallèle sur le même périmètre que `/code-review`/`security-audit`/`LESSONS.md` ;
`caveman` jamais sur une session de rédaction/pédagogie (la règle n°4 prime).

## Extensions du socle (pluggable)

Le socle est pensé pour être pluggable : les spécialisations optionnelles (outil tiers,
plugin Claude Code natif, agent dédié) sont cataloguées dans `EXTENSIONS.md` plutôt que
documentées au cas par cas ici — un seul registre, jamais deux sources de vérité. Même
invariant que `graphify`/`agent-reach` : jamais installées automatiquement par une skill
ou un hook, toujours sur demande explicite et *gated* (`security-audit` +
`sandbox-pretest`, ou un gating équivalent documenté par l'extension elle-même).
`onboard-project` et `update-harnais` proposent ce qui est pertinent selon la stack/le
besoin détecté — jamais plus qu'une mention ponctuelle, jamais insistant si déclinée.

C'est là, par exemple, qu'est cataloguée l'installation du binaire `herdr`
(runtime/multiplexeur de terminal pour agents de code) — infrastructure hors périmètre
skill/hook de ce socle, contrairement à `bmad-method`/`ecc-merge` qui, eux, fusionnent
réellement du contenu dans `.claude/` d'un projet.

## Sous-agents

Principe directeur : la session principale reste toujours l'orchestrateur ; chaque agent
ci-dessous est un travailleur scopé qu'elle embauche pour une tâche précise — jamais un
pair autonome qui déciderait seul.

| Agent | Rôle |
|---|---|
| `reader` | **Par défaut pour toute petite tâche de lecture/recherche** (où est défini X, lister/compter, extraire un fait d'un fichier) — épinglé sur Haiku (`model: haiku`), lecture seule, pour économiser des tokens. Passe-lui la main avant `Explore`/`general-purpose` ; pas pour du jugement. |
| `code-reviewer` | Revue d'un module/périmètre large (pas juste le diff courant) sans polluer le contexte principal. |
| `debugger` | Root-cause un bug (reproduire, isoler, diagnostiquer) sans remplir le contexte principal de bruit d'investigation. |
| `ecc-merge` | Fusionne un sous-ensemble ciblé (ou, avec confirmation explicite supplémentaire, l'intégralité) des composants ECC pertinents pour un projet web dans `.claude/` du projet — jamais automatique, passe par `security-audit` + `sandbox-pretest`. |

## Ce qui est contre-intuitif ici

Pourquoi/historique de chaque point : `DETAILS.md` et `SOURCES.md`.

- **Hook de garde** (`guard-dangerous-commands.js`) : bloque cinq catégories (suppression
  récursive large, destruction de disque, git destructif, code téléchargé pipé dans un shell,
  fichiers secrets via le shell) sans contournement possible, même en auto-approve. Un blocage
  n'est pas un bug (`rm -rf $VAR`, `curl … | sh`) : ne reformule pas, laisse l'utilisateur
  lancer la commande dans son terminal. Faux positif connu : un message de commit contenant
  ` : ` est lu comme `:refspec` — retire ce motif et sépare commit/push, sans toucher au hook.
- **`permissions.deny`** : secrets illisibles (`.env` et variantes énumérées, `*.pem`,
  `*.key`, `secrets/`, `~/.ssh`, `~/.aws`, `~/.config/gh`, `~/.agent-reach`…) ; `.env.example`
  reste lisible. Ajoute une variante au cas par cas, jamais un wildcard `.env.*`. Le hook
  étend le blocage aux lectures shell, à l'exfiltration réseau et à `git add`.
- `disableBypassPermissionsMode` : `--dangerously-skip-permissions` est désactivé ici.
- **Installer/mettre à jour le socle** : le one-liner `curl … | sh` est bloqué, c'est voulu.
  Propose que l'utilisateur le lance lui-même, ou (après confirmation) télécharge puis exécute
  en deux étapes, jamais pipées — c'est ce que fait `update-harnais`.
- **`SESSION.md` injecté** au démarrage sans demande : normal.
- **Session précédente coupée sans checkpoint** : `session-start-inject.js` injecte un ⚠ avec le
  transcript et l'heure de fin ; interroge-le (fin du fichier, ou via `reader`), croise avec
  `git status`/`diff`/`log`, fais un checkpoint, puis reprends.
- **Onboarding** : socle installé (`harnais.version`) sans `PROJECT.md` → le hook en écrit
  lui-même un squelette (stack détectée, « à confirmer »). Complète-le avec `onboard-project`
  (mode autonome) dès que le contexte le permet, sans bloquer la demande de l'utilisateur.
- **Auto-compact natif désactivé** : le socle contrôle le contexte lui-même.
  - Rappel non bloquant à 70 % de contexte (`context-watchdog.js`) → exécute `session-checkpoint`.
  - **Arrêt DUR à 85 % du contexte** (`hard-stop-guard.js`, après chaque outil) : si son message
    apparaît, obéis immédiatement. Seuls `Read`, `Write`/`Edit` sur `SESSION.md`/
    `.claude/session-log.md` et `ListAgents`/`SendMessage`/`TaskStop` passent. Finis le
    checkpoint, dis de fermer la session (ou `/clear`) ; ne tente rien d'autre, jamais réarmé seul.
  - **Arrêt dur crédits à 95 %** (fenêtre 5h, rappel doux à 85 %) : planifie une reprise automatique
    (`resume-after-reset.js` rouvre `claude --resume`, plafond d'actions dans
    `.claude/watchdog-config.json`). Ne « nettoie » jamais une tâche `HarnaisResume_*` sans demander.
    `credit-watchdog.js` couvre en réactif une coupure déjà survenue.
  - **Snapshot statusline périmé** : si la dernière valeur était en zone de vigilance, avertissement
    après 10 outils sans relevé, arrêt dur après 20.
  - **Agents en arrière-plan** : ils ne s'arrêtent pas seuls. Pendant l'arrêt dur, préviens
    (`SendMessage`, sauvegarde dans `session-log.md`) puis stoppe (`TaskStop`) chaque agent actif —
    best-effort. Toute tâche multi-parties confiée à un sous-agent doit lui demander de
    checkpointer au fil de l'eau dans `session-log.md`.
- **Installer une skill tierce** (`npx skills add`) n'est pas bloqué par le hook : vérifie la
  source exacte (dépôt + registre de paquet, pas seulement le nom — `graphify` en a plusieurs
  homonymes) ; `sandbox-pretest` si le doute persiste.
- **`update-check.js`** (seul hook réseau, API GitHub, 1×/24h, fail-open) n'applique jamais seul.
  Réglage `autoUpdate` dans `.claude/harnais-config.json` : `off` (aucun appel), `notify`
  (défaut), `apply` (opt-in : lance `update-harnais` sans redemander, s'arrête sur conflit ou
  anomalie). `graphify-check.js` : même patron, sans réseau, throttle 7 jours.

## Ce qui est volontairement absent (pour l'instant)

Pas de mémoire à score de confiance, pas de scan de sécurité multi-agents continu, pas de
règles par langage, pas de multi-harnais par défaut — disponibles à la demande via l'agent
`ecc-merge` (jamais automatique). Le socle compte 19 skills, 4 agents, 10 hooks (+ statusline)
par choix : à faire évoluer via `skill-builder`, pas par défaut. Pour toute évolution du socle
lui-même, lis `EVOLUTION.md` d'abord (invariants). Périmètre détaillé : `DETAILS.md`, `SOURCES.md`.
