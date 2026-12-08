# Sources de ce socle — ce qui a été pris, ce qui a été écarté, et pourquoi

Ce fichier existe parce que ce dépôt est un **socle destiné à être réutilisé et dérivé**,
pas un projet applicatif ordinaire. Sans ça, la raison d'être de chaque pièce s'oublie
avec le temps — y compris pour la personne qui l'a construit. À mettre à jour à chaque
fois qu'une nouvelle source inspire un changement du socle.

## ECC (github.com/affaan-m/ecc)

**Retenu** : la séparation stricte en couches — `rules/` (contraintes toujours actives),
`skills/` (workflows à la demande), `hooks/` (blocage déterministe par exit code),
`agents/` (sous-agents scopés). C'est l'architecture derrière ce socle, en miniature.

**Écarté (V1 initiale)** : les 277+ skills, 67 agents, le système de mémoire/
apprentissage continu ("instincts" avec score de confiance), et la couche sécurité
multi-agents (AgentShield). Pourquoi : conçus pour un usage professionnel à grande
échelle ; pour un usage solo étudiant, ce niveau d'appareillage coûterait plus en
maintenance qu'il n'apporterait de valeur. Un système de mémoire à moitié construit
donne une fausse confiance — pire que ne pas en avoir.

**Révisé en V1.15** : deux versions réduites de ces idées écartées ont été ajoutées sur
demande explicite de l'utilisateur, pas une dérive automatique — voir
"Décisions propres — V1.15" en bas de ce fichier pour le détail du périmètre retenu
(volontairement beaucoup plus restreint que l'original ECC) et de ce qui reste écarté
(scoring de confiance, auto-génération de skills, 277+ skills/67 agents, scanner
multi-agents continu, support multi-harnais).

## AIS-OS (github.com/nateherkai/AIS-OS)

**Retenu** : interviewer l'utilisateur *avant* de générer quoi que ce soit et dériver le
contenu du CLAUDE.md de ses réponses plutôt que d'un template générique — c'est comme ça
que ce socle a été construit. Le principe du cycle "diagnostic → une amélioration
livrée" a inspiré la logique de `skill-builder` comme levier d'évolution du socle dans
le temps.

**Écarté** : l'arborescence complète `context/`/`connections/` et les skills `/audit`/
`/level-up` telles quelles — pensées pour un contexte business (contenu, CRM, cadence
d'automatisation) qui ne correspond pas à un usage de développement logiciel école/
perso/prod.

## Karpathy skills (github.com/multica-ai/andrej-karpathy-skills)

**Retenu** : les 4 principes intégrés tels quels dans la règle non négociable n°5 du
CLAUDE.md — ne jamais deviner silencieusement une hypothèse ambiguë, ne rien ajouter
au-delà de la demande, changer chirurgicalement, transformer toute tâche vague en
critères de succès vérifiables. Directement applicable, aucune adaptation nécessaire.

## Tutoriel Notion "The Only Claude Code Tutorial You'll Ever Need"

**Retenu** :
- La structure CLAUDE.md en "5 questions" (quoi / comment on fait tourner les choses /
  quels patterns / qu'est-ce qui est contre-intuitif / comment on travaille) et le
  principe "point, don't dump" (table des matières, pas encyclopédie, <200 lignes).
- L'héritage de `CLAUDE.md` le long de l'arborescence de dossiers — voir la section
  "Où placer ce socle" dans `skill-builder`.
- Le triptyque skills/hooks/commands ("skills = comment Claude pense, hooks = garanties
  automatiques, commands = déclenché par toi").
- Le framework en 6 étapes pour construire une skill (Name it / Trigger / Outcome /
  Dependencies / Flow / Edge cases) et le principe de progressive disclosure
  (description → corps du SKILL.md → fichiers de référence) — intégrés dans
  `skill-builder`.
- La protection déterministe des fichiers secrets via `permissions.deny` dans
  `.claude/settings.json` — mécanisme natif Claude Code, complémentaire au hook déjà
  écrit pour les commandes destructrices.

**Écarté** :
- Le deny-list large du tutoriel qui bloque `npm install`/`pip install`/`curl`/`wget`/
  `ssh`/`scp`. Pensé pour un usage "business content" où le réseau et l'installation de
  paquets sont rares ; pour un usage école/perso/déploiement réel, ça casserait des
  usages légitimes au quotidien (installer une dépendance de cours, appeler une API,
  déployer par SSH/SCP sur un VPS).
- MCP, plugins, agent teams, `/loop`, git worktrees, remote control : utiles mais hors
  scope pour un socle V1 volontairement à 5 skills — à envisager plus tard via
  `skill-builder` si un besoin concret apparaît, pas par anticipation.

## skills.sh (www.skills.sh)

**Retenu** : référencé dans `skill-builder` comme étape de recherche préalable — avant
de construire une skill from scratch, vérifier si l'annuaire communautaire (en
particulier la skill `find-skills` de vercel-labs) couvre déjà le besoin.

**Écarté** : aucune skill de cet annuaire n'est installée par défaut dans ce socle V1 —
seulement référencé comme point de départ pour une recherche future.

## Décisions propres (hors sources étudiées)

### Continuité de session (`SESSION.md`, `session-checkpoint`, hooks `SessionStart`/`PreCompact`)

**Origine** : demande directe de l'utilisateur, pas une des 4 sources analysées. Besoin :
qu'une nouvelle session sache où en est le socle (niveau, fait, en cours, bloqué,
prochaines étapes) sans tout réexpliquer, y compris si une session précédente a été
coupée par une limite de contexte ou de crédit en plein milieu d'un traitement.

**Retenu** : `SESSION.md` comme pointeur court (jamais un journal qui grossit), injecté
automatiquement au démarrage par un hook `SessionStart` ; un hook `PreCompact` comme
filet de sécurité brut qui copie la fin du transcript dans `.claude/session-log.md`
avant qu'une compaction ne résume/perde le détail ; une skill `session-checkpoint` qui
documente comment et quand Claude doit mettre à jour `SESSION.md` lui-même — la
rédaction du résumé reste le travail de Claude, pas d'un hook (un hook ne raisonne pas).

**Écarté / limite assumée** : aucun hook ne peut intercepter une coupure brutale de
crédit en plein milieu d'une commande (rien ne tourne après un arrêt net du processus),
ni déclencher `/clear`/`/compact` à la place de l'utilisateur — seule la discipline de
checkpoints fréquents réduit ce risque. Une synchronisation Obsidian a été évoquée pour
plus tard : `SESSION.md` reste un markdown plat exprès pour rester compatible avec un tel
outil externe le jour venu, mais rien n'est construit pour ça dans cette passe.

### V1.4 — sandbox de pré-test, guide d'évolution, traçabilité git (2026-07-06)

**Origine** : demande directe de l'utilisateur — usage entreprise à venir, scripts
d'auto-amélioration du socle prévus, futur skill "checkpoint" de retour arrière
inter-sessions, et volonté que le socle reste solide quel que soit le modèle utilisé.

**Retenu** : skill `sandbox-pretest` (Docker d'abord — `--network none`, `--read-only`,
placeholders à la place des vrais secrets —, fallback dégradé annoncé comme tel) ;
`EVOLUTION.md` comme guide non chargé par défaut (invariants de la couche de garde,
cadre des scripts d'auto-amélioration, adaptation aux modèles, durcissement entreprise) ;
**git comme mécanisme de checkpoint/rollback** (un commit par évolution) avec
`session-log.md` horodaté + session ID (injecté par `session-start-inject.js`) pour
retrouver la conversation d'origine d'un changement ; batterie de tests du hook
versionnée dans `.claude/hooks/tests/`.

**Écarté** : un système de rollback maison sans git (fragile, réinvente moins bien) ;
l'auto-application par un script de changements sur les hooks/`settings.json`/règles
CLAUDE.md (interdit par invariant — un script propose, l'humain applique) ;
`session-log.md` versionné dans git (le filet PreCompact y copie des extraits bruts de
transcript, potentiellement sensibles — il reste local, dans `.gitignore`).

### V1.5 — socle installable en une ligne, fix du hook git add (2026-07-06)

**Origine** : demande directe de l'utilisateur — réutiliser le socle sur chaque nouveau
projet sans cloner le repo (le projet cible a son propre remote git), avec coexistence
possible avec d'autres méthodes (BMAD, GSD…) : le socle est la couche
architecture/cybersécurité de base, les méthodes de construction viennent par-dessus.

**Retenu** :
- **Dépôt public** + one-liners sans authentification (`curl … | sh`,
  `iwr … | iex`) — le socle ne contient aucun secret (audité), seul son design est
  exposé, et ça le rend partageable.
- **Bootstraps minces + moteur Node unique** (`install/apply.js`) : la fusion JSON est
  triviale en Node et quasi impossible en sh pur ; Node est déjà le prérequis des
  hooks ; une seule implémentation à maintenir ; zéro écriture de fichier côté
  PowerShell donc zéro problème de BOM/UTF-16.
- **Fusion additive à marqueurs** (`harnais:core` dans CLAUDE.md, `harnais:guard` dans
  .gitignore, clé `command` pour les hooks JSON, union pour deny) : jamais de
  remplacement de l'existant, backup `.harnais-bak` unique, idempotence par
  construction — relancer le one-liner = mise à jour.
- **Fix du faux positif `git add`** : la règle teste désormais les arguments du
  `git add` segment par segment (comme les prédicats rm), plus la commande entière —
  un nom de secret dans un message de commit voisin ne bloque plus. 11 cas de test
  ajoutés (138/138).
- `git add .`/`-A` **reste permissif** : le .gitignore posé par le socle,
  `permissions.deny` et `security-audit` couvrent déjà le staging global, et le hook
  ne peut pas inspecter l'arbre de travail.

**Écarté** : un dépôt template GitHub ("Use this template" — crée un repo entier au
lieu de s'ajouter à un projet existant) ; git submodule/subtree (couple le projet au
repo du socle, exactement ce que l'utilisateur voulait éviter) ; un installeur tout
PowerShell ou tout bash (double implémentation de la fusion, divergence garantie).

### V1.6/V1.7 — notifications toast, watchdogs crédits & contexte (2026-07-08)

**Origine** : demande directe de l'utilisateur — être prévenu par une vraie
notification Windows (pas une modale) des fins de tâche et attentes d'action (V1.6),
puis : sauvegarde automatique de l'état quand les crédits s'épuisent en pleine tâche +
reprise proposée à l'heure de réinitialisation, et checkpoint forcé à ~85 % de
contexte avant que l'auto-compact ne perde le détail (V1.7).

**Retenu** :
- **Toast WinRT sous AUMID dédié `ClaudeCode.Harnais`** (enregistré paresseusement en
  HKCU, sans admin), PowerShell en **enfant synchrone maintenu vivant 1,5 s** — les
  échecs historiques venaient de là : un toast émis par un process mort aussitôt après
  `Show()` est perdu, et un powershell détaché+caché est tué en ~1 s sur la machine
  cible (vraisemblablement Kaspersky). `msg.exe` rétrogradé en filet de secours.
  Logique partagée dans `lib/toast.js`.
- **La statusline comme capteur** (`statusline.js` → `statusline-snapshot.json`) :
  vérifié dans le binaire v2.1.204, c'est le SEUL canal local qui expose
  `context_window.used_percentage` et `rate_limits.five_hour.{used_percentage,
  resets_at}` — aucun hook ne reçoit ces données.
- **`StopFailure` (matcher `billing_error|rate_limit`)** comme déclencheur de la
  coupure crédits — événement vérifié dans le binaire (« fires instead of Stop when an
  API error ended the turn »). `credit-watchdog.js` : checkpoint brut dans
  session-log.md + tâche planifiée (`Register-ScheduledTask -StartWhenAvailable`,
  seul moyen de rattraper un PC en veille) à reset+1 min → `resume-after-reset.js` :
  toast, auto-suppression.
- **Reprise semi-automatique, pas headless** (choix utilisateur explicite) : un
  `claude -p --resume` autonome consommerait des crédits sans supervision et peut
  bloquer sur une permission ; le toast donne la commande `claude --resume <session>`,
  c'est l'humain qui la lance. **Ouverture automatique d'un terminal testée puis
  retirée** (2026-07-09, demande explicite) : l'utilisateur préfère lancer la reprise
  lui-même plutôt qu'une fenêtre qui s'ouvre seule — le toast suffit à l'informer.
- **Checkpoint forcé à 85 % au lieu d'un `/clear` auto** : `/clear`/`/compact` ne sont
  déclenchables par aucun hook ni SDK (vérifié) ; `context-watchdog.js` injecte une
  fois par session (ré-armé par PostCompact) l'ordre d'exécuter `session-checkpoint`,
  puis l'auto-compact intégré assure la continuité, avec `precompact-safety-net.js`
  en filet brut inchangé.

**Écarté** : SnoreToast/node-notifier (binaire tiers ou dépendance npm — le socle
reste zéro dépendance) ; le hook `Notification` pour détecter la limite de crédits
(il ne reçoit pas ce type de message) ; `schtasks.exe` pour planifier (n'expose pas
StartWhenAvailable) ; un seuil d'auto-compact configurable (n'existe pas dans Claude
Code) ; la relance automatique headless (risque crédits/permissions, voir ci-dessus).

### V1.8 — skill update-harnais (2026-07-09)

**Origine** : demande directe de l'utilisateur — il oublie de relancer le one-liner
d'installation sur ses autres projets quand une nouvelle version du socle sort (ex :
les watchdogs V1.6/V1.7), et voudrait une commande de mise à jour plus accessible.

**Retenu** :
- **Une skill invocable depuis le chat** (« mets à jour le harnais »), choix explicite
  de l'utilisateur face à l'alternative d'un simple alias de terminal — plus pratique
  quand on est déjà dans une session Claude Code sur le projet à mettre à jour.
- **Zéro nouvelle logique d'installation** : la skill télécharge `install.ps1`/
  `install.sh` dans un fichier (`-OutFile`/`-o`, jamais pipé) puis l'exécute
  directement (jamais pipé non plus) — exactement le mécanisme que CLAUDE.md prévoit
  déjà comme exception légitime au blocage `curl|sh` (règle n°2, section
  « contre-intuitif ») : télécharger puis exécuter en deux étapes séparées. Le script
  fait ensuite le travail habituel via `apply.js`, inchangé.
- **`apply.js` enrichi, pas dupliqué** : lecture de la version précédente avant
  écrasement de `.claude/harnais.version`, bannière consciente de la transition
  (« mise à jour vX → vY » / « déjà à jour »), et rappel de redémarrage de session
  uniquement affiché quand c'est pertinent (mise à jour, pas première installation).
- **Redémarrage de session laissé manuel** : aucun mécanisme ne permet à une skill de
  recharger les hooks/`settings.json` d'une session déjà démarrée — la skill le dit
  explicitement à chaque fois plutôt que de laisser croire à une mise à jour à chaud.

**Écarté** : un `update.ps1`/`update.sh` séparé au niveau du dépôt (duplication de
logique avec `install.ps1`/`install.sh` pour un gain purement cosmétique de nommage) ;
une confirmation bloquante supplémentaire avant le téléchargement (invoquer la skill
explicitement est déjà la confirmation) ; toute tentative de recharger les hooks à
chaud (n'existe pas côté Claude Code).

### V1.9 — arrêt dur contexte/crédits, inversion de deux choix V1.7 (2026-07-12)

**Origine** : demande directe de l'utilisateur (idée née d'un post Instagram) — l'IA
hallucine et dégrade dans le dernier quart avant l'auto-compact natif (~100 %) ; il
préfère un arrêt net et contrôlé (checkpoint + fermeture/nouvelle session) plutôt que
subir une compression automatique du contexte. Étendu ensuite, sur sa demande
explicite, aux crédits de la fenêtre 5h avec une reprise automatique bornée.

**Retenu** :
- **Auto-compact natif désactivé** (`autoCompactEnabled: false`) : le socle prend
  intégralement le relais du contrôle de contexte plutôt que de composer avec lui.
- **Deux niveaux au lieu d'un** : `context-watchdog.js` reste un rappel doux, non
  bloquant, mais son seuil descend de 85 % à 70 % (`UserPromptSubmit` uniquement) ;
  un nouveau hook `hard-stop-guard.js` (`PostToolUse`, sans matcher — vérifié après
  CHAQUE outil, pas seulement à l'envoi d'un message) impose un arrêt DUR à 85 % :
  blocage (`exit 2`, même mécanisme que `guard-dangerous-commands.js`) de tout outil
  sauf `Read` (n'importe quel fichier) et `Write`/`Edit` sur `SESSION.md` /
  `.claude/session-log.md`, pour forcer le checkpoint puis l'arrêt de la session par
  l'utilisateur. Jamais réarmé seul : seul un `/compact` manuel (event `PostCompact`)
  ou une nouvelle session repart propre.
- **Limite assumée et documentée** : `PostToolUse` s'exécute après l'outil — il ne
  peut pas empêcher celui qui vient de faire franchir le seuil, seulement contraindre
  le suivant. Accepté en connaissance de cause : c'est le seul event qui se déclenche
  après chaque outil plutôt qu'à l'envoi d'un message, condition explicitement
  demandée par l'utilisateur.
- **Inversion n°1 — seuil auto-compact configurable** : jugé absent de Claude Code en
  V1.7 (`autoCompactEnabled` existe bel et bien, vérifié via la doc officielle en
  V1.9) ET le socle ne cherche plus à composer avec l'auto-compact natif : il le
  désactive et le remplace entièrement.
- **Inversion n°2 — reprise crédits "jamais headless"** : le choix explicite de V1.7
  ("l'humain relance à sa main, pas de fenêtre qui s'ouvre seule") est renversé sur
  demande explicite de l'utilisateur. Arrêt dur proactif à 95 % des crédits 5h
  (mêmes règles de blocage que le contexte) : planifie la reprise (logique
  factorisée dans `lib/resume-scheduler.js`, partagée avec `credit-watchdog.js` —
  chemin réactif `StopFailure` inchangé par ailleurs) puis, à la réinitialisation,
  `resume-after-reset.js` ouvre un terminal VISIBLE (`Start-Process`, jamais
  `cmd start`) avec `claude --resume <session>` et une instruction de continuation
  injectée automatiquement (extraite de la section "En cours / bloqué" de
  `SESSION.md`) — bornée à la tâche en cours, rien d'autre.
- **Le blocage crédits est borné dans le temps, pas permanent** : `--resume` continue
  le MÊME `session_id`, donc la même entrée d'état (`watchdog-state.json`) est
  partagée entre la session bloquée et sa reprise. Le blocage reste actif tant que
  l'heure planifiée (`autoResumeUnblockAt`) n'est pas atteinte ; une fois franchie, il
  se lève de lui-même et seul le plafond anti-emballement prend le relais.
- **Plafond de sécurité anti-emballement** (demande explicite de l'utilisateur) :
  nombre d'actions d'outil pendant la reprise automatique (`.claude/watchdog-
  config.json`, `autoResumeMaxActions`, défaut 30, optionnel) OU contexte remontant
  à ≥85% pendant la reprise → force le même arrêt dur. L'event `Stop` avec
  `autoResumeActive` posé nettoie tout l'état crédits de l'épisode (jamais ambigu
  avec une session interactive classique, ce flag n'étant posé qu'au moment de
  planifier une reprise).

**Non vérifié empiriquement au moment de l'implémentation, à valider avant de
considérer acquis** (voir SESSION.md) : que `claude --resume <id> "texte"` accepte
bien un argument positionnel comme premier message en mode interactif après reprise ;
que le hook `hard-stop-guard.js` bloque réellement en conditions réelles (nécessite
une session fraîche, les hooks ne se rechargent pas à chaud — seule la batterie
dry-run de `.claude/hooks/tests/test-watchdogs.js` a été vérifiée à ce stade).

**Écarté** : un plafond basé sur une durée plutôt qu'un nombre d'actions (moins
prévisible d'un modèle/tâche à l'autre) ; une reprise headless silencieuse
(`claude -p`, envisagée puis explicitement écartée par l'utilisateur au profit d'un
terminal visible) ; un second fichier de hook séparé pour les crédits (dupliquerait
la logique de blocage/whitelist, déjà identique à celle du contexte).

## Décisions propres — V1.11 (collaboration multi-personnes, recherche, watchdog fiable)

**Contexte** : le socle commence à être utilisé sur des projets avec d'autres personnes.
L'utilisateur a remonté cinq manques constatés à l'usage (pas depuis une source externe
étudiée cette fois — décisions propres à ce socle) : pas de découpage en Stories avant de
coder, pas de réflexe Perplexity natif, aucune vérification de faille de sécurité connue
avant d'adopter une version de dépendance (ni de garde-fou contre le réflexe "erreur de
build → je change de paquet" sans vérifier), `deploy-checklist` figée sans recherche
active d'outils à jour, et surtout un **bug réel découvert à l'usage** dans le watchdog
crédits/contexte de V1.9.

**Le bug** : `hard-stop-guard.js` (`PostToolUse`) exige un snapshot `statusline.js` de
moins de 5 minutes pour détecter un franchissement de seuil. Si ce snapshot ne se
rafraîchit pas (rafale d'outils/sous-agents sans rafraîchissement de l'UI, hors contrôle
du socle), le hook sautait **silencieusement** toute détection — indiscernable d'un cas
réellement sain, alors même que les crédits réels continuaient de grimper. C'est
vraisemblablement la cause de l'impression utilisateur que "ça ne vérifie pas à chaque
étape", alors que la fréquence de check elle-même (après CHAQUE outil, sans matcher)
était déjà correcte depuis V1.9.

**Retenu — fix du fail-open** : mémoriser la dernière valeur connue de contexte/crédits
à chaque snapshot frais, avec un compteur d'appels consécutifs sans rafraîchissement. Si
le snapshot devient périmé alors que la dernière valeur connue était déjà en zone de
vigilance (≥75 % contexte ou ≥80 % crédits — volontairement sous les seuils durs, pour
réagir avant que ce soit critique), un avertissement est émis après 10 appels sans
nouveau relevé, puis un arrêt dur conservateur après 20 (réutilise le mécanisme
`forcedReason` déjà existant du plafond anti-emballement, plutôt qu'un nouveau chemin de
blocage). Sans base "en zone de vigilance", aucune escalade sur la seule staleness — une
session simplement peu active ne doit pas être punie.

**Retenu — seuils resserrés modérément** : `CREDIT_HARD_STOP_PCT` 95 → 90,
`CREDIT_THRESHOLD_PCT` (rappel doux) 90 → 85, pour garder un vrai buffer entre rappel et
arrêt dur (identique à l'écart contexte 70/85, inchangé). Choix délibéré entre les deux
options extrêmes présentées à l'utilisateur : ni la "sécurité maximale" (seuils ~80/85 %,
fenêtre de fraîcheur 60-90s) ni le statu quo (85/95 % inchangés) — un compromis qui
corrige le vrai bug sans sacrifier une part significative de la fenêtre 5h utilisable.

**Retenu — recherche renforcée** : `find-skills` (déjà présente) devient le mécanisme
d'identification de skills pertinentes par Story (BMAD, `onboard-project`/`dev-cycle`) et
par stack de déploiement (`deploy-checklist`), plutôt que de figer du contenu qui
deviendrait vite obsolète. Nouvelle skill `perplexity-research` : documentée comme
**optionnelle** (l'utilisateur n'a pas de clé API Perplexity au moment de cette décision)
— jamais un prérequis, jamais de clé en clair (`.mcp.json` avec expansion
`${PERPLEXITY_API_KEY}`, jamais littérale). Vérification de version de dépendance :
extension de `security-audit` (pas une nouvelle skill — le domaine y était déjà déclaré)
via l'API gratuite et sans clé d'OSV.dev, avec une règle explicite anti-swap-aveugle
(vérifier des versions antérieures du même paquet avant d'envisager un remplacement,
jamais de substitution silencieuse).

**Écarté** : une 7e règle non négociable dans `CLAUDE.md` pour la vérification de
dépendances — les 6 règles actuelles sont des invariants universels souvent adossés à un
hook déterministe, celle-ci est domaine-spécifique (renforcement de la règle 5 existante
+ renvoi croisé depuis `dev-cycle`/`security-audit` à la place). Une skill de déploiement
générique figée par techno — choix délibéré de recherche dynamique via `find-skills` à
chaque projet plutôt qu'un contenu qui se périmerait.

## Décisions propres — V1.12 (graphify)

**Contexte** : l'utilisateur a demandé d'installer "graphify" comme skill officielle du
socle (pas juste un usage personnel ponctuel dans ce dépôt) — un outil tiers qui
construit un graphe de connaissances interrogable d'un codebase (code, docs, schémas
SQL, PDFs) pour en explorer l'architecture.

**Recherche préalable (WebSearch/WebFetch/OSV.dev)** : "graphify" recouvre plusieurs
dépôts GitHub distincts sous des noms quasi identiques — signal classique de
prolifération de clones. Retenu comme source officielle : `Graphify-Labs/graphify`
(110k★/10.7k forks, société YC S26, site `graphify.com`, package PyPI `graphifyy`).
Écartés (mêmes noms/variantes proches, sans garantie sur leur contenu réel) :
`collabsoft/ai_graphify`, `sharkkyyy10/graphify-`, `wfsh2026/Skill-graphify`,
`rhanka/graphify`, `safishamsi/graphify`, deux listings sur des marketplaces tierces, un
domaine concurrent `graphify.net`, et un paquet PyPI voisin `lifeisforu-graphify`. OSV.dev
interrogé sur `graphifyy` : aucune CVE connue au moment de la rédaction — rassurant mais
non suffisant à lui seul (outil neuf, lecture large du repo, appels réseau).

**Retenu — conception en routage plutôt qu'en réinvention** : la nouvelle skill
`graphify` ne réimplémente ni la vérification de version de dépendance ni l'isolation
d'exécution — elle route explicitement vers `security-audit` (check OSV.dev + anti-swap-
aveugle, avec le rappel exprès des clones trouvés) et `sandbox-pretest` (première
exécution isolée), obligatoires avant toute installation réelle du CLI (`uv tool install
graphifyy`). Même patron que `perplexity-research` : optionnelle, jamais un prérequis
bloquant — retombe sur l'exploration native (`Grep`/`Glob`/agent `Explore`) si l'outil
n'est pas installé.

**Retenu — rupture assumée du compte "11 skills"** : la section "Ce qui est
volontairement absent" de `CLAUDE.md` fixait delibérément ce compte comme un choix de
sobriété, à faire évoluer "si le besoin s'en fait sentir, pas par défaut" — c'est
exactement ce cas : demande explicite de l'utilisateur, passée par `skill-builder`, pas
une dérive automatique. Le compte passe à 12 skills, documenté comme tel plutôt que
silencieusement laissé obsolète dans `CLAUDE.md`.

**Écarté** : exécuter réellement `uv tool install graphifyy`/`/graphify` sur la machine de
l'utilisateur au moment de cette décision — l'ajout au socle est une définition de skill
(documentation + garde-fous de routage), pas une installation du CLI tiers ; c'est à la
skill elle-même d'imposer les vérifications avant toute installation future sur un vrai
besoin.

**Suite V1.12 — trois chantiers demandés avant le commit/push** : l'utilisateur a validé
le commit de `graphify` mais a demandé d'y intégrer trois ajouts avant de pousser (donc
toujours V1.12, rien n'ayant encore été tagué/publié) : vérification automatique de
mise à jour au démarrage de session, un fichier `STATS.md` par projet pour comparer
l'usage du socle entre projets, et une habitude de tenir la documentation utilisateur à
jour au fil des évolutions.

**Retenu — vérification automatique (hook `update-check.js`)** : nouveau hook
`SessionStart` (entrée supplémentaire, à côté de `session-start-inject.js` — patron déjà
en usage pour plusieurs hooks sur un même événement) qui compare la version installée
(`.claude/harnais.version`) au dernier tag `vX.Y` publié sur GitHub, au plus 1×/24h par
projet (état dans `.claude/harnais-update-check.json`, gitignored). Ne fait
**qu'informer** (message dans le contexte, jamais d'application automatique) — cohérent
avec l'invariant `EVOLUTION.md` de confirmation humaine explicite avant toute action à
impact. Fail-open systématique : absence de `.claude/harnais.version` (dépôt source du
socle lui-même, ou projet non installé), timeout, erreur réseau → silence complet ; un
échec réseau ne met pas à jour le throttle, pour retenter à la session suivante plutôt
que d'attendre 24h de plus. Nouvelle lib `lib/latest-version.js` (comparaison de version
en tuples `[major, minor]`, jamais une comparaison de chaîne — même piège que documenté
dans `install.ps1`/`install.sh` pour `v1.10` vs `v1.9`) ; header `User-Agent` explicite
requis pour l'API GitHub via le module `https` natif de Node (contrairement à
`curl`/`Invoke-RestMethod`, qui le posent par défaut — sans lui l'API répond 403).
**Écarté** : un état "déjà notifié, ne plus redemander" — le rappel revient au rythme du
throttle tant que la version installée n'a pas changé, ce qui se résout naturellement
après une mise à jour, sans état de suppression supplémentaire à maintenir. **Écarté**
aussi : refactoriser la résolution de tag dupliquée dans `install.ps1`/`install.sh`/
`update-harnais` — hors périmètre de cette demande.

**Retenu — `STATS.md` + skill `harnais-stats`** : nouveau fichier par projet (template
`templates/STATS.md`, copié une fois comme `SESSION.md`, jamais écrasé), pensé pour être
collecté et comparé entre plusieurs projets — d'où une structure fixe (tableau "Usage
par skill" avec colonnes Utilisée/Pertinence/Problèmes) à ne pas faire dériver d'un
projet à l'autre. Contrairement à `session-checkpoint`/`onboard-project` (aucune n'a
d'étape de confirmation explicite avant écriture), `harnais-stats` **n'écrit jamais de
contenu sans accord explicite préalable** — nouvelle convention dans ce socle, dictée
par la nature du contenu (un jugement sur la pertinence d'un outil, pas un simple état
de travail). Réutilise l'agrégation déjà écrite dans `harnais-report`
(`.claude/harnais-metrics.jsonl` par `source`) pour la partie quantitative plutôt que de
la dupliquer. Skill nommée en écho à `harnais-report` (les deux tournent autour de
l'usage du socle) mais rôles distincts : `harnais-report` = quantitatif pur, à la
demande, jamais persisté ; `harnais-stats` = qualitatif + quantitatif, persisté,
toujours avec accord. Compte skills : 12 → 13 (avec `graphify`, ajouté dans la même
version : 11 → 13 au total). **Écarté** : un outil d'agrégation multi-projets des
`STATS.md` collectés — l'utilisateur a dit vouloir faire cette comparaison lui-même, pas
demandé un outil pour ça.

**Retenu — habitude de documentation à jour + rattrapage immédiat** : `EVOLUTION.md`
étape 4 ("Documenter") étendue pour inclure explicitement `README.md` quand un
changement touche à l'usage visible du socle. Rattrapage réel effectué dans la foulée
(pas seulement la règle pour l'avenir) : `README.md` était resté à **V1.8** pendant que
le socle était passé à V1.12 — bandeau de version, liste des skills (8 listées sur 13
réelles), nombre de hooks ("6" sur 9 réels, avec description des 3 manquants :
`hard-stop-guard.js`, `resume-after-reset.js`, `update-check.js`), règles
`permissions.deny` ("29" sur 39 réelles, recomptées depuis `.claude/settings.json`), et
une affirmation devenue fausse depuis V1.10 (`.env.example` prétendu illisible, alors
que la liste énumérée depuis V1.10 le rend lisible) — corrigée au passage. Constat que
cette dérive documentaire est exactement ce que l'utilisateur signalait : la preuve que
la règle seule (sans rattrapage) n'aurait pas suffi.

**Retenu — `checkpoint-pause`/`checkpoint-resume`** : dernier ajout demandé avant le
commit — une commande manuelle pour arrêter proprement une session (l'utilisateur doit
partir, la tâche prend plus de temps que prévu) sans perdre l'avancement, et sa
contrepartie pour reprendre, y compris dans une autre session. Deux skills distinctes
plutôt qu'une extension de `session-checkpoint` : celle-ci est un checkpoint réfléchi de
fin d'étape (réécrit toutes les sections), alors que `checkpoint-pause` doit être rapide
et mécanique (urgence par hypothèse — ne touche que "En cours / bloqué" + la ligne
"Dernier checkpoint"), et sa contrepartie `checkpoint-resume` n'a pas d'équivalent
existant (aucune skill ne "reprenait" explicitement sur commande avant celle-ci).
Noms préfixés `checkpoint-` (plutôt que les mots seuls `pause`/`resume`) pour éviter tout
recoupement avec une éventuelle commande native de Claude Code, et pour se regrouper
visuellement avec `session-checkpoint` dans la table de routage. Clarification
documentée explicitement dans les deux skills et le README : une skill ne peut pas
s'auto-interrompre — Échap/Ctrl+C (natif à Claude Code) reste le geste qui arrête une
action en cours, `checkpoint-pause` ne fait que capturer l'état et s'arrêter ensuite,
volontairement, sans continuer la tâche. Compte skills : 13 → 15 (11 → 15 au total sur
cette même version V1.12).

## Décisions propres — V1.13 (fix install.ps1, refonte MONITORING.csv)

**Contexte** : rapport d'incident utilisateur — `install.ps1` s'est bloqué
indéfiniment (deux fois) lors d'un `update-harnais` réel, `node.exe` figé à 0% CPU sans
sortie ni erreur, alors qu'invoquer `apply.js` directement fonctionne normalement.

**Retenu — sondage de progression dans `install.ps1`** : l'investigation (lecture
directe du code) a écarté les deux hypothèses du rapport — `install.ps1` ne s'autodétruit
jamais lui-même (seul le dossier temporaire d'extraction est nettoyé, en `finally`,
après la fin de `apply.js`), et il n'a jamais capturé sa propre sortie (`& node ...`
héritait déjà directement la console) ; la tentative de contournement du rapport
utilisant `-RedirectStandardOutput` vers un vrai fichier a d'ailleurs reproduit le même
blocage, ce qui écarte aussi tout deadlock de pipe. Cause probable non confirmable à
distance : un antivirus/EDR local retenant `node.exe` le temps d'une vérification de
réputation sur un script fraîchement téléchargé. Plutôt que de deviner un correctif
pour une cause invérifiable, l'invocation passe de l'opérateur `&`
(`Start-Process -PassThru` testé en premier, écarté : son `.ExitCode` s'est révélé
peu fiable une fois le process terminé) à `System.Diagnostics.Process` direct, qui
sonde la progression et affiche après 60s un avertissement one-shot avec la commande de
contournement exacte à copier-coller — jamais de kill automatique. `update-harnais/
SKILL.md` documente ce problème connu. Vérifié bout-en-bout (chemin heureux et chemin
d'erreur) sur un dossier de projet de test. **Écarté** : modifier `install.sh`
(aucune preuve du même symptôme sur Unix) ou ajouter un `Unblock-File` (efficacité
incertaine sur la cause réelle, `Expand-Archive` ne propage pas nécessairement le
Mark-of-the-Web aux fichiers extraits).

**Retenu — `STATS.md` → `MONITORING.csv`** : deux défauts remontés par l'utilisateur à
l'usage du `STATS.md` introduit en V1.12 — un format markdown à table réécrite en place
ne se prêtait pas à un usage de journal d'événements (l'exemple déclencheur étant
justement l'incident `install.ps1` ci-dessus, que l'utilisateur veut voir consigné comme
un fait daté), et le déclenchement de la skill `harnais-stats` ("jamais sans accord
explicite") n'avait pas de règle claire pour le cas où Claude remarque un problème de
lui-même. `MONITORING.csv` reprend le même statut create-only que l'ancien `STATS.md`
(template copié une fois, jamais réécrasé) mais en format CSV **append-only** (une
ligne = un événement daté, jamais réécrite) — même idiome que
`.claude/harnais-metrics.jsonl`, choisi plutôt qu'une table à réécrire pour conserver
l'historique complet au lieu de l'écraser à chaque relevé. `harnais-stats` gagne deux
modes clairement distincts : **automatique** (Claude remarque un fait concret en cours
de travail — incident, faux positif, ou succès notable — annonce en une phrase puis
écrit directement, sans confirmation bloquante) et **interactif** (demande ouverte
explicite — déroulé inchangé : proposer, agréger via `harnais-report`, noter la
pertinence, confirmer avant d'écrire). Colonne `projet` dérivée automatiquement du nom
de dossier (jamais demandée) plutôt que d'ajouter une étape de question à la création du
fichier — cohérent avec la demande explicite de réduire les questions bloquantes non
nécessaires. **Écarté** : un fichier séparé en plus de `STATS.md` (l'utilisateur a
choisi le remplacement complet, un seul mécanisme) ; un nouveau hook de rappel
périodique façon `update-check.js`/`context-watchdog.js` pour le mode automatique — la
détection reste un jugement de Claude en contexte, pas un mécanisme à seuil/throttle,
conformément à ce que l'utilisateur a demandé.

## Décisions propres — V1.14 (arrêt dur crédits : stopper proprement les agents en arrière-plan)

**Contexte** : rapport d'incident utilisateur — sur un autre projet, l'arrêt dur crédits
(90%) s'est déclenché correctement sur la session principale (checkpoint écrit dans
SESSION.md/session-log.md), mais plusieurs agents lancés en arrière-plan (`Agent` tool)
étaient encore en cours au même moment et ont continué à consommer des crédits jusqu'à
être coupés net par l'épuisement réel du quota, sans sauvegarde propre.

**Diagnostic confirmé par lecture du code** (pas une supposition) : la détection de
seuil dans `hard-stop-guard.js` exige que le `session_id` de l'appel d'outil corresponde
à celui du snapshot statusline (`sameSessionSnapshot`). Un agent en tâche de fond n'a pas
de statusline propre — ses propres appels tombent donc systématiquement dans la branche
"snapshot périmé", et comme il n'a jamais eu de relevé frais pour accumuler
`lastKnownCtx`/`lastKnownCredit`, même l'escalade de secours sur staleness (fix V1.11)
ne peut jamais se déclencher pour lui. Un sous-agent est donc **structurellement
invisible** à ce mécanisme — pas un bug ponctuel, une limite de conception du hook.

**Retenu — orchestration plutôt que télémétrie par agent** : donner à chaque sous-agent
sa propre mesure de crédits n'aurait pas de sens (les crédits sont un compteur de
compte/fenêtre, pas par agent). Le correctif vit côté session principale, qui sait
quels agents elle a lancés et n'a pas encore vus revenir : la whitelist de
`hard-stop-guard.js` (jusqu'ici limitée à `Read` et `Write`/`Edit` sur `SESSION.md`/
`session-log.md`) s'étend à `ListAgents`/`SendMessage`/`TaskStop`, et `blockMessage()`
donne désormais la séquence explicite à suivre : (1) `SendMessage` à chaque agent encore
actif lui demandant de sauvegarder immédiatement dans `session-log.md`, (2) terminer le
checkpoint habituel — son temps sert naturellement de fenêtre de réaction, pas besoin
d'attente artificielle (aucun outil de `sleep` n'est de toute façon whitelisté), (3)
`TaskStop` sur chacun en filet de sécurité, qu'il ait eu ou non le temps de sauvegarder.
**Écarté** : `TaskOutput` dans la whitelist — il peut rapatrier tout le transcript d'un
agent dans le contexte, contre-productif pendant un arrêt d'urgence ; `ListAgents` seul
suffit pour savoir qui tourne encore, les notifications de fin arrivant de toute façon
automatiquement.

**Limite assumée, actée avec l'utilisateur (question posée explicitement)** : ce reste
du best-effort, pas une garantie à 100% — un agent en plein milieu d'un unique appel
d'outil au moment du `TaskStop` perd ce qui n'est pas encore écrit. Convention
complémentaire documentée dans `CLAUDE.md` : toute tâche multi-parties confiée à un
sous-agent doit lui demander explicitement de checkpointer sa progression au fil de
l'eau dans `session-log.md`, pas seulement dans son rapport final, pour limiter la perte
réelle. C'est strictement mieux que la situation actuelle (coupure incontrôlée par le
vrai quota, aucune chance de sauvegarde), pas une résolution complète du problème.

**Retenu — seuil crédits remonté de 90% à 95%** : décision explicite de l'utilisateur,
pour se garder une marge dédiée à cette séquence d'arrêt propre (prévenir, laisser une
fenêtre de réaction, stopper, finir le checkpoint) plutôt que d'attendre le mur des
100%. Ironie assumée : V1.11 avait justement resserré ce même seuil de 95% à 90% pour
réagir plus tôt ; le retour à 95% n'est pas un désaveu de ce choix mais une réponse à un
problème différent (agents en vol, pas détection tardive) — les deux raisonnements
restent valides dans leur contexte respectif, documentés l'un et l'autre. Toutes les
mentions documentaires de "90%" ont été mises à jour en cohérence (`README.md`,
`CLAUDE.md`, commentaires d'en-tête de `context-watchdog.js`/`credit-watchdog.js`/
`resume-scheduler.js`/`resume-after-reset.js`), sauf les entrées historiques de ce
fichier qui documentent fidèlement l'état des versions passées. Test de régression
(`test-watchdogs.js`, seuil 95%↔90% de V1.11) devenu obsolète avec ce changement,
remplacé par un test de la nouvelle frontière (94% passe, 95% bloque) plutôt que
supprimé silencieusement.

## Décisions propres — V1.15 (mémoire project-local, audit config, détection paquets)

**Contexte** : demande directe de l'utilisateur — améliorer le socle en s'inspirant
d'ECC (github.com/affaan-m/ecc), après recherche (`WebFetch` sur le repo) confirmant
qu'il s'agit d'un framework complet (293 skills, 68 agents, mémoire à score de confiance,
AgentShield, multi-harnais) très au-delà du périmètre solo de ce socle. Clarifié en deux
tours de questions explicites avec l'utilisateur (pas une interprétation libre) : (1)
périmètre réduit à trois chantiers scopés — mémoire persistante, audit de config,
détection de gestionnaire de paquets —, pas d'import en bloc du reste ; (2) déclenchement
automatique en fin de session pour la mémoire, pas seulement sur demande.

**Retenu — `LESSONS.md` (mémoire persistante project-local)** : fichier à la racine,
inspiré du "Memory Vault" d'ECC (Markdown inspectable) mais volontairement réduit — pas
de score de confiance ("instincts"), pas d'auto-génération de skill à partir des leçons
accumulées. Différence déterminante avec ECC repérée avant de concevoir quoi que ce
soit : Claude Code dispose déjà nativement d'une mémoire auto-apprise
(`~/.claude/projects/.../memory/`), mais elle est **globale au compte**, pas versionnée
avec le projet — elle ne suit pas le repo quand il est cloné ailleurs ou distribué comme
socle à un nouveau projet/collaborateur. `LESSONS.md` comble exactement ce manque
(project-local, suivi par git) sans dupliquer la mémoire native. Format repris du
triptyque règle/pourquoi/comment-l'appliquer qui fonctionne déjà dans cette mémoire
native, adapté au contexte d'un projet. Organisé par thème (pas chronologique),
contrairement à `.claude/session-log.md` (journal chronologique, hors git).

**Retenu — déclenchement par extension de `session-checkpoint`, pas un nouveau hook** :
option choisie plutôt qu'un hook `Stop` dédié. `EVOLUTION.md` distingue deux couches —
critique/déterministe (hooks) vs non-critique/jugement du modèle (CLAUDE.md/skills).
Décider si un moment de session constitue une "leçon non-évidente" est un jugement
sémantique qu'un hook JS ne peut pas trancher, seulement rappeler — et un hook qui ne
ferait que rappeler dupliquerait `context-watchdog.js` sans valeur ajoutée réelle.
`session-checkpoint` gagne donc un déclencheur "systématiquement avant de terminer une
session", et une règle explicite de ne rien écrire si rien de non-évident n'a été appris
— pour ne pas reproduire le piège du "système à moitié construit = fausse confiance"
déjà identifié dans la section ECC de ce fichier, cette fois appliqué à l'automatisation
elle-même plutôt qu'à la mémoire. Un hook `Stop` dédié reste envisageable plus tard si
l'usage réel montre que Claude oublie trop souvent — pas anticipé par construction.

**Retenu — `config-audit` (AgentShield réduit)** : nouvelle skill qui audite `.claude/`
lui-même (settings.json, hooks, serveurs MCP, surface d'injection de prompt dans
CLAUDE.md/SKILL.md) plutôt que le code du projet — complémentaire à `security-audit`
(code/dépendances) sans le dupliquer. Choisi parmi les briques d'ECC comme celle qui
colle le mieux à l'identité déjà très sécuritaire de ce socle (hook de garde,
`permissions.deny`, anti-bypass). Volontairement réduit face à l'AgentShield original :
rapport ponctuel sur demande, jamais un scanner continu multi-agents, et ne bloque
jamais rien par lui-même — les garanties bloquantes restent le rôle exclusif de
`guard-dangerous-commands.js` (invariant `EVOLUTION.md`).

**Retenu — détection du gestionnaire de paquets dans `onboard-project`** : petit ajout
à l'étape de détection de stack existante (déjà basée sur les fichiers présents) pour
aussi déduire le gestionnaire depuis le lockfile (dont `uv`/`uv.lock` pour Python,
explicitement demandé par l'utilisateur), et le noter dans `PROJECT.md`. Signale
l'ambiguïté plutôt que de deviner si plusieurs lockfiles coexistent.

**Écarté** : les 293 skills/68 agents d'ECC, le support multi-harnais (Cursor/Codex/
Zed/etc.), la couche de commandes slash dédiée, une couche de règles par langage
(`rules/typescript`, `rules/python`...) — l'utilisateur ne l'a pas retenue parmi les
idées mineures proposées. Un repo tiers d'économie de tokens évoqué par l'utilisateur en
cours de discussion, nom non retrouvé sur le moment — explicitement reporté à une session
ultérieure, pas construit à l'aveugle. Compte skills : 15 → 16 (`config-audit`).

## Décisions propres — V1.16 (graphify proactif, note caveman)

**Contexte** : le repo tiers d'économie de tokens reporté en V1.15 est identifié —
`JuliusBrussee/caveman`, un plugin global déjà installé dans l'environnement Claude Code
de l'utilisateur, mode de compression de sortie. Demande directe : réduire la dépense de
token sur les sessions de code (objectif chiffré fixé par l'utilisateur : au moins -33%,
« tout le monde ne peut pas se permettre l'abo le plus cher »), et faire en sorte que
`graphify` (déjà présent depuis V1.12, mais jamais référencé par `onboard-project`) aide
Claude à avoir une image claire du projet sans redécouverte répétée coûteuse en tokens.

**Retenu — recommandation `graphify` dans `onboard-project` + hook `graphify-check.js`
(les deux, sur demande explicite)** : une mention ponctuelle dans l'interview one-shot ne
couvre pas le cas d'un repo onboardé puis grossi des semaines après — d'où un second
levier, un hook `SessionStart` qui reprend le patron exact d'`update-check.js` (fail-open,
throttle, jamais d'action lui-même) mais entièrement local : pas d'appel réseau, juste un
comptage de fichiers borné (seuil ~200, dossiers de bruit exclus) et une vérification
d'absence de manifeste de stack reconnu, plus une lecture bornée de
`harnais-metrics.jsonl` pour savoir si `graphify` a déjà été utilisé sur ce projet (éviter
de harceler quelqu'un qui s'en sert déjà). Throttle à 7 jours (pas 24h comme
`update-check.js`) : ce n'est pas une info qui change vite. Limite assumée et documentée :
le hook ne vérifie pas si l'outil est réellement installé sur la machine — ce serait un
appel process externe, hors de ce qu'un hook fs-only fait par conception.

**Retenu — note `caveman` dans `CLAUDE.md`, pas une skill du socle** : `caveman` reste
hors dépôt (c'est un plugin global de l'environnement, pas quelque chose que ce socle
possède ou distribue) — documenté comme une recommandation contextuelle, même patron que
`perplexity-research`/`graphify` (optionnel, jamais un prérequis), pour ne pas dupliquer
une capacité déjà disponible globalement (règle de `skill-builder`). Tension explicite
documentée avec la règle n°4 du socle (expliquer le pourquoi prime sur la compacité en
contexte pédagogique) : la note tranche par contexte — code pur oui, rédaction/pédagogie
non — plutôt que par un défaut global qui aurait pu entrer en conflit avec le but
d'apprentissage de ce socle.

**Vérification de l'objectif -33%, suivie dans `MONITORING.csv`** : mesuré via
`caveman-stats` (déjà disponible, externe au socle) en comparant les tokens de sortie sur
2-3 tâches de code représentatives avant/après activation de `caveman` + recommandation
`graphify` — pas une affirmation déclarée sans ce chiffre mesuré (règle n°3). Décision
prise après la première rédaction de cette section : plutôt qu'une mesure ponctuelle
documentée une seule fois ici, chaque mesure (à cette version et aux suivantes) devient
une ligne `type=feedback` dans `MONITORING.csv` (`skill_ou_composant=caveman`/`graphify`,
voir `harnais-stats`) — ce qui permet de suivre la tendance au fil des mises à jour, pas
seulement un instantané. Première mesure : pas encore faite au moment de cette entrée —
l'infrastructure de recommandation vient d'être posée, la mesure réelle est la prochaine
étape.

**Écarté** : automatiser l'installation de `graphify` ou l'activation de `caveman` —
les deux restent des décisions humaines explicites, jamais déclenchées par un hook ou une
skill elle-même (invariant `EVOLUTION.md`). Compte hooks : 9 → 10 (`graphify-check.js`).

## Décisions propres — V1.17 (agent-reach gated, note ponytail/règle 5, herdr environnement)

**Contexte** : l'utilisateur demande d'améliorer le socle avec trois outils tiers
repérés sur GitHub (herdr, agent-reach, ponytail) — trois natures différentes
(infrastructure terminal, capability layer avec credentials, plugin de philosophie de
code), donc trois traitements différents plutôt qu'un patron unique.

**Retenu — `agent-reach` en skill gated** : même patron que `graphify` (routage vers
`security-audit` + `sandbox-pretest`, jamais de réinvention), avec deux garde-fous
propres à cet outil : (1) son installation officielle fait récupérer par l'agent une
doc d'instructions hébergée sur GitHub — traité comme du contenu non fiable à lire
avant exécution, jamais suivi aveuglément ; (2) ses credentials multi-plateformes
vivent hors repo (`~/.agent-reach/config.yaml`) — ajout à `permissions.deny` en défense
en profondeur, et avertissement explicite sur le risque de bannissement de compte
(cookie scraping) repris des mainteneurs eux-mêmes. Pas de hook `SessionStart` de
recommandation proactive (contrairement à `graphify-check.js`) : non demandé, périmètre
limité à la skill.

**Retenu — `ponytail` en note + enrichissement règle 5** : son `/ponytail-review` /
`/ponytail-audit` / `/ponytail-debt` recoupent déjà `/code-review`, `security-audit` et
`LESSONS.md` — une skill dédiée dupliquerait une logique existante. L'esprit de son
"escalier de décision" avant d'écrire du code est en revanche directement utile et
rejoint déjà la règle n°5 (principes Karpathy) : reformulé dans une nouvelle puce, pas
copié verbatim, sans installer le plugin lui-même.

**Retenu — `herdr` en note documentaire + installation manuelle** : infrastructure
terminal, hors du périmètre hooks/skills/agents du socle. Sur demande explicite de
l'utilisateur, installation réelle sur sa machine via le script officiel
`https://herdr.dev/install.ps1`, téléchargé puis exécuté en deux étapes séparées
(jamais pipé) — même règle que l'installeur du socle lui-même.

**Écarté** : installation automatique de l'un des trois outils par un hook ou une
skill — reste une décision humaine explicite dans chaque cas (invariant `EVOLUTION.md`).
Pas de skill dédiée pour `ponytail` (redondance assumée plutôt que doublon). Compte
skills : 16 → 17 (`agent-reach`). Compte `permissions.deny` : 39 → 40.

## Décisions propres — V1.18 (socle pluggable : EXTENSIONS.md, agent ecc-merge, skill bmad-method)

**Contexte** : reformulation explicite de l'utilisateur en cours de session — le but
réel n'est pas d'ajouter ECC/BMAD/herdr comme trois cas isolés, mais de rendre **le
socle lui-même** pluggable et évolutif, avec de futures extensions ajoutées selon un
patron reconnaissable plutôt qu'au cas par cas.

**Retenu — registre unique `EXTENSIONS.md`** : fichier possédé par le socle (propagé
par `update-harnais`, même mécanisme que `EVOLUTION.md` dans `install/apply.js`), qui
catalogue les spécialisations optionnelles indépendamment de leur mécanisme
d'installation. Deux mécanismes coexistent volontairement plutôt qu'un seul imposé :
le vrai système de plugin natif de Claude Code (marketplace) quand l'outil tiers en
propose déjà un (cas de BMAD-METHOD) ; la convention déjà établie par `graphify`/
`agent-reach` (skill ou agent *gated*, routé vers `security-audit`+`sandbox-pretest`)
quand il ne s'agit que d'un repo/CLI tiers sans plugin natif (ECC, `agent-reach`,
`graphify`). `graphify` et `agent-reach` ont été rétrofités dans ce registre (une ligne
chacun + un pointeur dans leur `SKILL.md`) sans toucher à leur logique interne.

**Retenu — `ecc-merge` en agent dédié, pas une skill** : demande explicite de
l'utilisateur, cohérente avec le principe qu'il a formulé — la session principale reste
toujours l'orchestrateur, chaque agent est un travailleur scopé qu'elle embauche pour
une tâche précise. Recherche (WebFetch sur affaan-m/ecc) confirme qu'ECC supporte déjà
l'installation par sous-ensemble (`install.sh --skills X,Y`, `--profile minimal
--with capability:...`, "each component is fully independent") — le sous-ensemble ciblé
sur la stack détectée est la valeur par défaut recommandée. L'intégralité reste
possible mais seulement avec une confirmation explicite **supplémentaire** qui rappelle
la réserve de fond déjà documentée en V1.15 (mémoire à score de confiance, AgentShield
continu — "un système à moitié construit donne une fausse confiance") : **révision
explicite de la portée de la décision V1.15, pas une réécriture silencieuse** — la
réserve elle-même n'est pas retirée, seulement un chemin d'opt-in conscient est ajouté
par-dessus.

**Retenu — `bmad-method` en skill gated, distincte des "Stories BMAD" existantes** :
la terminologie légère déjà présente dans `onboard-project`/`dev-cycle` ne change pas.
Recherche (WebFetch sur bmad-code-org/BMAD-METHOD) confirme un vrai plugin Claude Code
natif disponible (`/plugin marketplace add bmad-code-org/bmad-plugins`, V7 preview) en
plus du chemin stable (`npx bmad-method install`) — les deux documentés, stable
recommandé par défaut.

**Écarté** : pas de nouveau hook `SessionStart` pour proposer les extensions (choix
explicite de l'utilisateur de rester sur `onboard-project` + `update-harnais`) ; pas de
refonte du patron "socle dérivé" déjà documenté dans `EVOLUTION.md` dans cette même
évolution (périmètre gardé chirurgical, une seule évolution à la fois) ; `herdr` ne
gagne aucun mécanisme de fusion `.claude/` — il reste une note dans `CLAUDE.md`, pas une
entrée installable depuis une skill/agent, puisqu'il ne fusionne rien dans un projet
(runtime machine, pas un composant `.claude/`). Compte skills : 17 → 18 (`bmad-method`).
Compte agents : 2 → 3 (`ecc-merge`).

## Décisions propres — V1.19 (non publiée)

- **`reader`** (agent Haiku, lecture seule) : défaut pour les petites tâches de lecture.
- **`MAP.md`** : carte du dépôt créée/lue par Claude avant toute recherche exploratoire (règle dans CLAUDE.md, non injectée).
- **Allègement contexte** : checkpoints V1.11→V1.17 déplacés de SESSION.md vers session-log.md ; puces V1.11/V1.14 de CLAUDE.md condensées (détail ici, § V1.11/V1.14).
- **Filet anti-session-coupée** : marqueur au démarrage + comparaison mtime de SESSION.md au démarrage suivant (pas de modif de skill nécessaire) ; test `test-session-start-inject.js` 5/5.
- **`lessons-harvest`** (19e skill) : récolte les LESSONS.md des projets du registre `~/.claude/harnais-projects.txt` (rempli par onboard-project/update-harnais, hors dépôt) ; rapport seul, validation utilisateur, pas de réseau. Alternative écartée : remontée via update-harnais (risque de fuite).
- **`autoUpdate`** (`.claude/harnais-config.json`, off/notify/apply, défaut notify) : l'utilisateur a demandé une mise à jour journalière désactivable. `apply` révise explicitement l'invariant "confirmation humaine avant action à large impact" (EVOLUTION.md) en le remplaçant par un consentement durable opt-in ; risque assumé : un dépôt GitHub compromis serait exécuté sans relecture. Tests update-check 26/26.
- **Mini-boucles de vérification** (`dev-cycle` + règle n°5) : retour d'expérience de l'utilisateur — sur les grosses tâches, des petites étapes chacune vérifiée donnent un meilleur résultat qu'une grande boucle. Pas de nouveau hook : c'est une consigne de méthode, non appliquée mécaniquement.
- **Long texte en sections** : même retour d'expérience utilisateur appliqué à la rédaction (un .md par section, fusion, passe de cohérence). Avis de l'utilisateur, non mesuré.
- **Onboarding autonome + reprise après session coupée** : le hook `session-start-inject.js` rappelle d'onboarder (harnais.version sans PROJECT.md) et, après une session sans checkpoint, injecte le chemin du transcript précédent (stocké dans session-open.json, ou déduit à côté du transcript courant) et son heure de fin. Tests 9/9. Non vérifié en conditions réelles : format/emplacement du transcript et suivi effectif de la consigne par Claude.
- **Budget de contexte au démarrage** (demande : <=5 % contexte, <=3 % crédits) : `CLAUDE.md` 26,6→15 Ko (texte intégral déplacé verbatim dans `DETAILS.md`, propagé par `apply.js`, non injecté), `SESSION.md` 8,3→2,6 Ko, table des skills réduite (doublon des descriptions déjà chargées). Total injecté ~24 Ko ≈ 7,3k tokens ≈ 3,6 % d'une fenêtre 200k (hypothèse prudente, 3,3 octets/token). Test `test-startup-budget.js` (31 Ko statique, 2 Ko dynamique). Le % de crédits n'est PAS mesurable par le socle : seul le volume d'entrée l'est. Ajout du paragraphe « Esprit des règles » (garde-fous, pas bridage de la créativité).
- **Mesure A/B réelle** (`claude -p --model haiku`, dossiers voisins `ab-sans`/`ab-avec`, même mini projet, prompt « OK ») : sans socle 27 146 tokens d'entrée ; avec socle 32 430 (+5 284, +19 %, soit ~2,6 % d'une fenêtre 200k). À cache chaud et sessions stables, coût égal à ~$0,001 près (0,0031 vs 0,0039). Défaut trouvé et corrigé : l'ID de session injecté changeait le message à chaque démarrage et invalidait le cache de prompt (~12k tokens réécrits à chaque session) → header désormais constant (l'ID reste dans la dernière ligne « démarrée » de session-log.md). Reste volatil, par nature : l'avertissement de session non checkpointée et le rappel d'onboarding. Non mesuré : tâche réelle (P2), fenêtre réelle de l'utilisateur, % de crédits du plan.
- **Mesure A/B tâche réelle (P2)** (Haiku, « ajoute mul + assertion + lance le test », 6 tours chacun, résultat correct des deux côtés) : sans socle 111 253 tokens d'entrée cumulés / 0,030 $ ; avec socle 135 618 / 0,044 $ (+22 % tokens, +47 % coût, surtout l'écriture de cache). Sorties identiques (~913 tokens). **Constat négatif** : l'onboarding autonome n'a PAS eu lieu (aucun PROJECT.md créé) alors que le rappel était injecté — la consigne n'a pas été suivie par Haiku sur une tâche simple en mode -p. Échantillon de 1 par bras, un seul modèle.
- **Retest onboarding sur le modèle par défaut** (Sonnet 5.5, `-p`, tâche « ajoute sub + test », 6 tours, 163 342 tokens, 0,1985 $) : aucun PROJECT.md créé ; le modèle a lui-même signalé « je n'ai pas lancé l'onboarding automatique ». Il a donc vu le rappel et choisi de ne pas l'exécuter (consigne concurrencée par « ne fais que ce qui est demandé » ; l'outil Skill n'était peut-être pas autorisé en `-p`, non vérifié). Conclusion : la consigne seule ne suffit pas.
- **Onboarding rendu mécanique** (suite au retest négatif Haiku + Sonnet 5.5) : `session-start-inject.js` écrit un `PROJECT.md` squelette (stack/gestionnaire détectés par manifestes ou *.py, le reste « à confirmer », marqué « généré automatiquement ») si `harnais.version` existe sans PROJECT.md ; jamais d'écrasement ; rappel constant tant que le marqueur reste (cache-stable). Exception assumée au principe « les hooks ne font qu'informer » : seul hook qui écrit un fichier projet. Vérifié : tests unitaires + `claude -p` réel dans ab-avec (PROJECT.md créé, stack Python). Non vérifié : que Claude complète ensuite le squelette.
- **Relecture anti-contradictions (V1.19)** : règle n°5 « n'ajoute rien » vs prescriptions du socle (PROJECT/MAP/SESSION/LESSONS) → exceptions explicitées ; ligne `onboard-project` mise à jour (squelette écrit par le hook). Reste assumé : règle n°4 (pédagogie) vs plugins caveman/ponytail, tranché par « la règle n°4 prime ». **Invariant 4 d'EVOLUTION.md (un changement = un commit)** : V1.19 publiée en un seul commit groupé, comme V1.18 — écart assumé et documenté ici, non scindé car CLAUDE.md/SESSION.md mêlent plusieurs changements.
