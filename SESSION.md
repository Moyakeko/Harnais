# SESSION.md — état actuel (pointeur, pas journal)

> Injecté automatiquement au démarrage de chaque session (hook `SessionStart` —
> `.claude/hooks/session-start-inject.js`, qui injecte aussi le session ID courant).
> Mis à jour par Claude via la skill `session-checkpoint` après chaque étape
> significative. Reste court : c'est une table des matières de l'état actuel, pas un
> journal qui s'accumule. L'historique détaillé (daté + session ID) vit dans
> `.claude/session-log.md`, non chargé par défaut et hors git.

## Niveau / statut actuel

**V1.18 faite localement, pas encore commitée/poussée (V1.17 non plus).** L'utilisateur
a reformulé en cours de session l'objectif réel : rendre **le socle lui-même pluggable**,
pas juste ajouter des outils isolés. Nouveau registre `EXTENSIONS.md` (racine, possédé
par le socle comme `EVOLUTION.md`) catalogue les spécialisations optionnelles ; `herdr`/
`graphify`/`agent-reach` y sont désormais référencés, et deux nouvelles entrées
rejoignent le registre : l'agent `ecc-merge` (fusion ciblée ou intégrale d'ECC pour
projets web) et la skill `bmad-method` (vrai framework BMAD-METHOD, plugin Claude Code
natif ou CLI).

(Historique V1.12→V1.17 : voir `.claude/session-log.md` et `SOURCES.md`.)

## Fait

- **`EXTENSIONS.md`** (nouveau, racine) : registre central — extension, mécanisme
  (plugin natif Claude Code vs skill/agent *gated*), où c'est documenté, ce qui la
  déclenche, son gating, son statut. 5 entrées : `graphify`, `agent-reach`,
  `bmad-method`, `ecc-merge`, `herdr`. Propagé par `update-harnais` : une ligne ajoutée
  dans `install/apply.js` juste après celle d'`EVOLUTION.md`.
- **`.claude/agents/ecc-merge.md`** (nouveau, 3e agent du socle) : fusionne un
  sous-ensemble ciblé d'ECC (affaan-m/ecc) par défaut, ou son intégralité seulement avec
  une confirmation explicite **supplémentaire** qui rappelle la réserve déjà documentée
  en V1.15 (mémoire à score de confiance, AgentShield continu) — révision assumée et
  explicite de la portée de cette décision, pas une réécriture silencieuse. Seul agent
  du socle avec `Write`/`Edit` (les deux autres sont lecture seule).
- **`.claude/skills/bmad-method/SKILL.md`** (nouvelle, 18e skill) : installe le vrai
  framework BMAD-METHOD (bmad-code-org/BMAD-METHOD) — stable (`npx bmad-method install`)
  ou plugin Claude Code natif (`/plugin marketplace add bmad-code-org/bmad-plugins`,
  V7 preview). Distincte de la terminologie légère "Stories BMAD" déjà existante, qui ne
  change pas.
- **`onboard-project`** (nouvelle étape 4) et **`update-harnais`** (nouvelle étape 9) :
  proposent les extensions pertinentes du catalogue selon la stack/le besoin détecté —
  jamais un nouveau hook `SessionStart` (choix explicite de l'utilisateur).
- **`CLAUDE.md`** : nouvelle section "Extensions du socle (pluggable)" (remplace le
  paragraphe `herdr` autonome de V1.17), principe orchestrateur/agents embauchés
  formalisé en intro de "Sous-agents", décomptes 18 skills/3 agents.
- **`SOURCES.md`** : nouvelle entrée V1.18, qui référence et étend — sans l'effacer — la
  décision V1.15 sur ECC.
- **Vérifié** : `node .claude/hooks/tests/test-guard.js` → 138/138 (aucun hook touché).
  `install/apply.js` testé end-to-end sur dossier scratch : création d'`EXTENSIONS.md`,
  double exécution idempotente, puis modification locale + nouvelle exécution → diff
  affiché + `.harnais-bak` créé + remplacé (même comportement qu'`EVOLUTION.md`).

## En cours / bloqué

Rien de bloquant. **Pas encore commité/poussé** (V1.17 et V1.18 toutes les deux en
attente) — demander confirmation avant (feedback mémoire : "commit" veut dire push + tag
si bump de VERSION, jamais un commit local seul).

## Prochaines étapes

1. Commit + tag (probablement directement `v1.18`, englobant V1.17 non encore taguée) +
   push, sur confirmation explicite de l'utilisateur.
2. Test manuel réel de `ecc-merge` et `bmad-method` le jour où un vrai projet web se
   présente — pas encore fait, seule la structure a été vérifiée par relecture (ce
   dépôt n'est pas lui-même un projet web).
3. Test manuel réel de `agent-reach` (V1.17, toujours pas fait).
4. Sur les projets réellement bloqués dans la boucle `update-harnais` : relancer
   `update-harnais` maintenant que `v1.14`+ est publiée avec le fix.
5. Test manuel réel de bout en bout du mécanisme agents/arrêt dur crédits — non
   réalisable en session normale, seule la batterie automatisée l'a vérifié jusqu'ici.
6. Test manuel réel de la skill `graphify` le jour où le besoin se présente.
7. Test manuel du fix de staleness du watchdog (V1.11) en conditions quasi réelles.
8. Futur skill "checkpoint" (retour arrière inter-sessions) : cadrage dans
   `EVOLUTION.md`, à construire via `skill-builder` quand le besoin se présente.
9. Optimisation des tokens : chantier volontairement reporté par l'utilisateur.

## Problèmes rencontrés / limites connues

- Le hook de garde est un anti-accident, pas un anti-adversaire — la règle n°1 de
  CLAUDE.md reste la défense d'intention ; pour du code réellement suspect,
  `sandbox-pretest` est la réponse, pas le hook.
- La skill `find-skills` peut faire exécuter `npx skills add ...` sans être interceptée
  par le hook de garde — vigilance normale requise, documenté dans CLAUDE.md (le cas
  `graphify` en est un exemple concret).
- `update-check.js` est le seul hook du socle qui fait un appel réseau — throttlé,
  fail-open, jamais bloquant, mais c'est un changement de nature (aucun hook existant
  n'en faisait avant V1.12) à garder en tête si un futur hook réseau est envisagé.
- Support de `hookSpecificOutput.additionalContext` sur `PostToolUse` (utilisé par
  `hard-stop-guard.js`) toujours non confirmé en conditions réelles — voir "Prochaines
  étapes" du chantier V1.11 précédent, non repris ici pour rester court.
- Les patterns `**/` de `permissions.deny` sont relatifs au projet : un fichier secret
  hors projet reste lisible, sauf les chemins home couverts par des règles `~/` explicites.
- `disableBypassPermissionsMode` neutralise silencieusement `--dangerously-skip-permissions`
  sans message d'erreur explicite.
- `PostToolUse` s'exécute après l'outil : celui qui fait franchir un seuil s'est déjà
  exécuté, impossible à annuler.
- Whitelist du hard-stop : seuls les appels d'outil `Write`/`Edit` sur SESSION.md/
  session-log.md passent — un `Bash` qui redirige vers ces mêmes fichiers reste bloqué.
- Éditer `.claude/settings.json`/des messages de commit heredoc contenant `.env`+`cat`
  peut être bloqué par le classificateur de sécurité d'Anthropic (faux positif observé en
  V1.10) — contournement : `Write` du fichier complet, ou `git commit -F <fichier>`.
- `Start-Process -PassThru` en PowerShell : `.ExitCode` s'est révélé peu fiable une fois
  le process terminé (vide au lieu du vrai code) — préférer
  `[Diagnostics.Process]::Start(...)` direct (`New-Object`/`::new` sur `ProcessStartInfo`)
  dès qu'un script PowerShell doit lire un code de sortie fiable après une attente
  (découvert en corrigeant le hang `install.ps1`).

## Dernier checkpoint

2026-10-14 — **V1.18 faite localement, pas commitée.** Reformulation de l'utilisateur en
cours de session (après V1.17) : le vrai but est un socle pluggable/évolutif, pas 3
ajouts isolés. Nouveau registre `EXTENSIONS.md` (racine, possédé par le socle comme
`EVOLUTION.md`, propagé par `install/apply.js`) référence désormais `graphify`/
`agent-reach`/`herdr` et deux nouvelles entrées : agent `ecc-merge` (fusion ciblée/
intégrale d'ECC pour projets web, gated) et skill `bmad-method` (vrai framework
BMAD-METHOD, plugin natif ou CLI). `onboard-project`/`update-harnais` proposent les
extensions pertinentes (pas de nouveau hook). `SOURCES.md` documente une révision
explicite — pas silencieuse — de la portée de la décision V1.15 sur ECC. Tests guard
138/138, `apply.js` vérifié end-to-end sur dossier scratch (création, idempotence,
diff+backup). Détail complet dans `SOURCES.md` § "Décisions propres — V1.18". Session :
5d06ad34-4512-42e2-8008-33cbf114f2a5.

2026-10-14 — **V1.17 faite localement, pas commitée.** Trois outils tiers demandés par
l'utilisateur (herdr, agent-reach, ponytail), traités chacun selon sa nature après
AskUserQuestion de clarification : skill `agent-reach` gated (comme `graphify`,
`permissions.deny` +1 pour ses credentials `~/.agent-reach/`), note `ponytail` +
nouvelle puce règle 5 (pas de skill dédiée, redondance assumée avec `/code-review`/
`security-audit`/`LESSONS.md`), `herdr` 0.9.4 installé réellement sur la machine
(`install.ps1` téléchargé puis exécuté directement, jamais pipé, lu avant exécution) +
documenté en note. `CLAUDE.md`/`README.md`/`SOURCES.md`/`VERSION`/`settings.json` mis à
jour (17 skills, 40 règles deny). Tests guard 138/138 OK. Détail complet dans
`SOURCES.md` § "Décisions propres — V1.17". Session :
5d06ad34-4512-42e2-8008-33cbf114f2a5.

2026-10-02 — **V1.15 commitée (`25dd535`), taguée (`v1.15`) et poussée** : trois
chantiers inspirés d'ECC scopés explicitement avec l'utilisateur (après recherche
`WebFetch` sur le repo source) — `LESSONS.md` (mémoire project-local versionnée avec
git, maintenue par `session-checkpoint` en fin de session), `config-audit` (AgentShield
réduit, jamais bloquant), détection du gestionnaire de paquets dans `onboard-project`.
6 suites de tests hooks inchangées (138/61/32/30/21/129 OK), `apply.js` testé sur
dossier scratch (création + idempotence + non-écrasement d'un `LESSONS.md` existant).
Détail complet dans `SOURCES.md` § "Décisions propres — V1.15". Session :
7e5cd61c-df2f-41b5-a493-222f6973007a.

2026-09-17 — **V1.14 taguée/poussée** : fix de la boucle infinie `update-harnais`
(`VERSION` dérivée du tag `--tag` réellement résolu par `install.ps1`/`install.sh` au
lieu d'une constante hardcodée dans `apply.js` — cause racine du rapport utilisateur,
confirmée par lecture directe du code et de l'historique git) + le chantier
"arrêt dur crédits/agents" déjà commité (`74bd2c2`). Tag `v1.14` créé et poussé
(confirmé par l'utilisateur), vérifié en rejouant `install.sh` réel contre GitHub
depuis un dossier séparé. `README.md` (bandeau de version), `EVOLUTION.md` (invariant
4) et `update-harnais/SKILL.md` mis à jour en cohérence. Session :
686f571e-a62e-4144-896b-9a664571e1b8.

2026-08-26 — **Post-V1.13 ("V1.14")** : arrêt dur crédits remonté à 95% + arrêt propre
des agents en arrière-plan (`ListAgents`/`SendMessage`/`TaskStop` whitelistés pendant
l'arrêt dur crédits/contexte) — fait, vérifié (129/129 + 138/138 + inspection manuelle
du message), pas commité. Parti d'un rapport d'incident réel de l'utilisateur (agents
coupés par la vraie limite de crédits plutôt que par notre watchdog). Détail complet
dans `SOURCES.md` § "Décisions propres — V1.14". Session :
84685b68-10db-43f1-8dbf-65e2346d91a6.

2026-08-26 — **Post-V1.12 ("V1.13")** : fix hang `install.ps1` (commité/poussé,
`70a0681`) + refonte `STATS.md` → `MONITORING.csv`/`harnais-stats` (commité/poussé,
`9d82e3b`, tagué `v1.13`). Partis tous les deux d'un rapport d'incident réel de
l'utilisateur (bug `update-harnais` + retour d'usage sur `STATS.md`). Détail complet
dans `SOURCES.md` § "Décisions propres — V1.13". Session :
84685b68-10db-43f1-8dbf-65e2346d91a6.

2026-08-25 — **V1.12 complète, commitée/taguée/poussée depuis** : graphify + update-check.js +
STATS.md/harnais-stats + rattrapage doc + checkpoint-pause/checkpoint-resume, dans la
même session (recherche via 3 agents Explore pour les chantiers F/G/H, un plan par
chantier écrit et approuvé en mode plan). 15 skills, 9 hooks au total désormais. Tests :
6 suites, 405/405 au total (nouveau test-update-check.js 21/21). Plan détaillé dans
`C:\Users\hp\.claude\plans\je-souhaiterais-installer-graphify-ancient-wolf.md`. Session :
9d4a541f-3d3f-43e0-8258-336003ac8184.

2026-08-24 — **V1.11 terminée** : les 5 chantiers (BMAD Stories, Perplexity optionnelle,
vérification CVE de dépendance + anti-swap-aveugle, déploiement piloté par find-skills,
fix du watchdog crédits/contexte) faits et vérifiés. Plan détaillé dans
`C:\Users\hp\.claude\plans\sharded-booping-toast.md`. Tests : 5 suites, 384/384 au
total. Commit (`6ba4bd7`), tag (`v1.11`) et push confirmés par l'utilisateur et
exécutés. Session : 58e33e41-469f-4f91-bc2e-4319038c86ec. Détail dans
`.claude/session-log.md`.
