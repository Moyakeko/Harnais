# MAP.md — carte du dépôt (où chercher quoi)

> Créée par Claude, maintenue par Claude. Courte et utile : un répertoire → son rôle.
> Consultée AVANT toute recherche Glob/Grep exploratoire ; mise à jour quand la structure change.

| Chemin | Rôle |
|---|---|
| `CLAUDE.md` | Règles et mode d'emploi du socle (injecté à chaque session) |
| `SESSION.md` | État courant (pointeur) ; historique daté dans `.claude/session-log.md` (hors git) |
| `SOURCES.md` | Pourquoi de chaque version/décision (V1.x), détail historique |
| `EVOLUTION.md` / `EXTENSIONS.md` | Invariants du socle / registre des extensions pluggables |
| `LESSONS.md`, `MONITORING.csv` | Leçons non évidentes / journal d'incidents daté |
| `install.ps1`, `install.sh`, `install/apply.js` | Installation + mise à jour du socle dans un projet (apply.js = fusion/copie) |
| `templates/` | Fichiers modèles copiés dans les projets |
| `.claude/settings.json` | Hooks, `permissions.deny`, réglages (autoCompact off…) |
| `.claude/hooks/*.js` | Hooks : garde (`guard-dangerous-commands`), arrêt dur (`hard-stop-guard`), watchdogs, update/graphify-check |
| `.claude/hooks/lib/` | Code partagé (metrics, resume-scheduler, toast, latest-version) |
| `.claude/hooks/tests/` | Suites de tests des hooks (`test-guard.js` = 138 cas) |
| `.claude/skills/<nom>/SKILL.md` | Les 18 skills du socle |
| `.claude/agents/*.md` | Sous-agents : `reader` (Haiku), `code-reviewer`, `debugger`, `ecc-merge` |
