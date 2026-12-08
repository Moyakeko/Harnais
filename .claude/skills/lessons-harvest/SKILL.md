---
name: lessons-harvest
description: Récolte les LESSONS.md des autres projets utilisant le socle (via le registre ~/.claude/harnais-projects.txt) et propose, sous forme de rapport validé par l'utilisateur, ce qui mérite d'être intégré au socle lui-même. À lancer depuis le dépôt source du socle. Triggers on "récolte les leçons", "lessons-harvest", "améliore le harnais avec les leçons des projets".
---

# lessons-harvest

Les `LESSONS.md` des projets contiennent des pièges non évidents découverts en vrai.
Cette skill les remonte vers le socle — en rapport seul, jamais en modification
automatique : c'est toi qui valides, ensuite seulement on édite le socle.

## Registre

`~/.claude/harnais-projects.txt` : un chemin absolu de projet par ligne, hors de tout
dépôt (jamais commité). `onboard-project` et `update-harnais` y ajoutent le projet
courant s'il n'y est pas déjà ; l'utilisateur peut aussi l'éditer à la main.

## Déroulé

1. Lis le registre. Absent ou vide : dis-le et arrête-toi (rien à récolter).
2. Pour chaque chemin : ignore ceux qui n'existent plus (signale-les), puis lis
   **uniquement** `<projet>/LESSONS.md` — jamais un autre fichier du projet. Délègue
   cette lecture à l'agent `reader` (Haiku) ; le tri ci-dessous reste à la session
   principale.
3. Si une leçon contient ce qui ressemble à un secret, un identifiant ou un nom de
   client : arrête-toi et préviens (règle n°1), ne la recopie pas.
4. Classe chaque leçon : **générique** (valable quel que soit le projet) ou **propre au
   projet** (stack, client, bug précis — à écarter). Regroupe les doublons ; une leçon
   qui revient dans plusieurs projets est le signal le plus fort, mets-la en tête.
5. Produis un rapport (dans le chat, pas de fichier) : pour chaque candidat générique,
   la leçon reformulée, les projets d'où elle vient, et la cible proposée — règle dans
   `CLAUDE.md`, garde-fou dans une skill existante, ou cas de test pour un hook.
6. Attends la validation de l'utilisateur candidat par candidat avant d'éditer quoi que
   ce soit, puis consigne la décision dans `SOURCES.md`.

## Ce que cette skill ne fait pas

- Aucun accès réseau, aucun push, aucune écriture dans les autres projets.
- Aucune lecture hors `LESSONS.md` de chaque projet (`permissions.deny` reste actif).
- Aucune modification du socle sans validation explicite.

## Télémétrie

En fin de skill, journalise une ligne (best-effort) :
`node .claude/hooks/lib/metrics.js "skill:lessons-harvest" "harvest" "<résumé court>"`
