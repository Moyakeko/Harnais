---
name: onboard-project
description: Use once at the very start of a new project built on this harness (school assignment, personal project, or real deployment for the user/friends). Sets up a short PROJECT.md capturing project nature, stack, constraints, and deployment target. Triggers on "onboard", "nouveau projet", "démarre ce projet", "configure ce repo", or when CLAUDE.md exists but no PROJECT.md does yet.
---

# onboard-project

Interview courte (one-shot, à ne pas refaire à chaque session) pour capturer le contexte
minimal d'un nouveau projet posé sur ce socle. Inspiré du principe d'onboarding d'AIS-OS,
mais volontairement réduit : pas de business context complet, juste ce qui change le
comportement de Claude sur ce repo précis.

## Mode autonome (défaut depuis V1.19)

Le hook `SessionStart` écrit un squelette `PROJECT.md` (marqué « généré automatiquement »)
sur un projet où le socle est installé et te demande de le compléter : tu n'attends
**aucune** demande de l'utilisateur, tu l'enrichis toi-même, dès cette session, pour que la mémoire du projet ne soit jamais perdue. Concrètement :
déduis tout ce que tu peux (stack, gestionnaire de paquets, `README`, `git log`, premier
message de l'utilisateur), écris `PROJECT.md` tout de suite, et marque `à confirmer` ce
que tu ne sais pas — un `PROJECT.md` imparfait vaut mieux qu'un absent. Ne bloque jamais
la demande de l'utilisateur : traite-la d'abord ou en parallèle. L'étape 5 (questions)
devient une **seule** question groupée, posée au moment naturel (fin de ta première
réponse) et seulement pour ce qui change vraiment l'implémentation ; repo vide et message
sans contexte → `PROJECT.md` minimal, à compléter plus tard.

## Quand se déclencher

- Dès la première session sur un repo où le socle est installé mais sans `PROJECT.md` à
  la racine (le hook te le rappelle ; fais-le même sans qu'on te le demande).
- L'utilisateur demande explicitement "onboard ce projet" / "configure ce repo".

Ne te redéclenche pas si `PROJECT.md` existe déjà — dans ce cas, lis-le plutôt que de
reposer les questions.

## Déroulé

1. Vérifie si `PROJECT.md` existe déjà à la racine. S'il existe, arrête-toi ici et
   contente-toi de le lire pour charger le contexte.
2. Détecte la stack automatiquement à partir des fichiers présents (`package.json`,
   `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `pom.xml`, etc.) — ne
   demande pas à l'utilisateur ce que tu peux déduire toi-même du repo. Déduis aussi le
   gestionnaire de paquets depuis le lockfile présent, pour utiliser la bonne commande
   sans redemander (Node : `package-lock.json`→npm, `pnpm-lock.yaml`→pnpm,
   `yarn.lock`→yarn, `bun.lockb`→bun ; Python : `uv.lock`→uv, `poetry.lock`→poetry,
   `Pipfile.lock`→pipenv, `requirements.txt` seul→pip). Si plusieurs lockfiles
   coexistent (migration d'un gestionnaire à l'autre), signale l'ambiguïté à
   l'utilisateur plutôt que de deviner — note-le dans `PROJECT.md` une fois tranché.
3. Si le repo dépasse ~200 fichiers suivis (`git ls-files | wc -l`, ou un comptage
   équivalent excluant `node_modules`/`.git`/`venv`/`.venv`/`dist`/`build`/`target`/
   `__pycache__`) **ou** qu'aucun manifeste de stack reconnu n'a été trouvé à l'étape
   précédente, mentionne une fois la skill `graphify` comme option pour cartographier
   l'architecture avant l'interview — ne l'installe ni ne la lance jamais depuis cette
   étape (voir `graphify` pour les vérifications `security-audit`/`sandbox-pretest`
   obligatoires avant toute première installation). Ne répète pas la suggestion si
   l'utilisateur décline.
4. Propose les extensions pertinentes du catalogue `EXTENSIONS.md` selon la stack/le
   besoin détecté à l'étape 2 — stack web (React/Next/Django/Rails/Laravel/Spring/
   Quarkus...) → `ecc-merge` ; plusieurs fonctionnalités distinctes déjà entrevues →
   `bmad-method` en plus du découpage léger "Stories BMAD" (étape 6) ; projet qui
   anticipe des sessions longues/multi-machines → note `herdr`. Une mention ponctuelle
   par extension pertinente, jamais insistant si déclinée, jamais d'installation depuis
   cette étape (chaque extension a son propre gating, voir `EXTENSIONS.md`).
5. Pose au maximum ces questions (saute celles dont la réponse est évidente depuis le
   repo ou le contexte de la conversation) :
   - Nature du projet : devoir/TP noté, projet perso, ou service à faire tourner pour de
     vrais utilisateurs (toi/proches) ?
   - Contraintes spécifiques : deadline, grille de correction, exigences du cours
     (langage imposé, style imposé) ?
   - Y a-t-il déjà des utilisateurs réels ou des données réelles en jeu (change le niveau
     de prudence sur les migrations/déploiements) ?
   - Cible de déploiement envisagée, si déjà connue (sinon, laisse `à définir` — ne force
     pas une réponse, `deploy-checklist` s'en chargera le moment venu).
6. Écris un `PROJECT.md` court à la racine (10-20 lignes, pas plus) avec ces réponses.
   Ne duplique pas ce que `CLAUDE.md` couvre déjà (les règles non négociables restent
   dans `CLAUDE.md`, pas ici).
7. Si l'interview a fait émerger plusieurs fonctionnalités distinctes, découpe-les en
   Stories (format et critère de déclenchement dans
   `references/bmad-story.md`) et ajoute-les dans une section `## Backlog (Stories)` **à
   la fin de `PROJECT.md`** (pas de fichier séparé — un seul fichier suffit, voir "Ce que
   cette skill ne fait pas"). Pour chaque Story, un appel `find-skills` en mode recherche
   pour repérer les skills candidates avant de coder.
8. Propose un smoke test du socle fraîchement installé :
   `node .claude/hooks/tests/test-guard.js` — doit afficher N/N tests OK. C'est le
   smoke test décrit dans `EVOLUTION.md` ; deux minutes, et on sait que la couche de
   garde tient sur ce projet et cette machine.
9. Explique en une phrase à l'utilisateur ce que ça change concrètement pour la suite
   (ex: "comme c'est noté avec une deadline, je vais éviter les refactors non demandés
   et prioriser un code qui marche et qui respecte l'énoncé").

10. Enregistre ce projet pour `lessons-harvest` : ajoute son chemin absolu (`pwd`) au registre
    `~/.claude/harnais-projects.txt` s'il n'y est pas déjà (un chemin par ligne, fichier hors
    dépôt, créé au besoin). Best-effort : un échec ne change rien au déroulé.

## Ce que cette skill ne fait pas

Ne génère pas d'arborescence `context/`/`connections/` façon AIS-OS complète — c'est trop
lourd pour un usage solo multi-projets. Un seul fichier `PROJECT.md` suffit.

## Télémétrie

En fin de skill, journalise une ligne (best-effort, n'affecte jamais le déroulé si la
commande échoue) :
`node .claude/hooks/lib/metrics.js "skill:onboard-project" "onboarding" "<résumé court>"`
