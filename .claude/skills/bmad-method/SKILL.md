---
name: bmad-method
description: Installe le vrai framework agile BMAD-METHOD (bmad-code-org/BMAD-METHOD —
  personas PM/Architecte/Dev/QA, boucle Clarifier→Planifier→Construire→Apprendre) via
  son plugin Claude Code natif ou son CLI npx, distinct de la terminologie légère
  "Stories BMAD" déjà présente dans onboard-project/dev-cycle. Optionnelle, jamais un
  prérequis. Triggers on "bmad-method", "installe BMAD", "framework BMAD", "workflow
  agile multi-agents".
---

# bmad-method

Wrapper du vrai framework tiers **BMAD-METHOD** (`bmad-code-org/BMAD-METHOD`, MIT, actif)
: workflow agile outillé pour le développement assisté par IA, avec des personas
d'agents dédiés (PM, Architecte, Dev, QA) et une boucle Clarifier → Planifier →
Construire et vérifier → Apprendre et ajuster. Optionnelle — jamais un prérequis
bloquant, même patron que `graphify`/`agent-reach`.

Cataloguée dans `EXTENSIONS.md` aux côtés des autres extensions optionnelles du socle.

## Quand se déclencher / ne pas se déclencher

- Se déclenche : l'utilisateur veut un vrai workflow agile multi-agents outillé (pas
  juste un découpage de tâches) — plusieurs features distinctes émergent à l'onboarding,
  ou une demande explicite du framework.
- Ne se déclenche pas pour un simple découpage de tâches : la terminologie légère
  "Stories BMAD" déjà présente dans `onboard-project`/`dev-cycle`
  (`references/bmad-story.md`) continue de fonctionner sans cette skill — ne propose
  cette skill que si ce découpage léger ne suffit plus.

## Vigilance source

Dépôt canonique : `github.com/bmad-code-org/BMAD-METHOD`. Pas de clone/homonyme connu au
moment de la rédaction de cette skill — vérifie quand même l'URL exacte avant toute
installation, même réflexe anti-typosquatting que documenté dans `security-audit`.

## Avant toute première installation (obligatoire)

1. **`security-audit`** : vérifie la version visée (paquet npm `bmad-method`, ou plugin
   marketplace) avant installation — pas de CVE connue au moment de la rédaction, à
   revérifier à chaque installation réelle.
2. **`sandbox-pretest`** : premier run isolé avant un usage sur un projet contenant des
   données sensibles — l'installeur stable exécute du code Node/Python et touche au
   système de fichiers du projet.

## Installation (une fois les deux vérifications faites)

Deux chemins, selon la maturité recherchée :

- **Stable (recommandé par défaut)** — nécessite Node 20.12+ et Python 3.10+ :
  ```
  npx bmad-method install
  ```
- **V7 preview alpha**, via le vrai système de plugin natif de Claude Code :
  ```
  /plugin marketplace add bmad-code-org/bmad-plugins
  ```
  (ou `npx skills add bmad-code-org/BMAD-METHOD` pour la CLI Skills). Plus récent, moins
  éprouvé — à réserver à qui veut spécifiquement les fonctionnalités preview.

## Usage

Se référer à la doc officielle du dépôt au moment de l'usage (commandes `bmad-build`,
`bmad-help`, etc. — évolue vite, ne pas figer une liste ici qui deviendrait obsolète).

## Optionnalité

Si l'outil n'est pas installé, la terminologie légère "Stories BMAD" déjà présente dans
`onboard-project`/`dev-cycle` continue de fonctionner sans changement — cette skill
n'est qu'un complément pour qui veut le vrai framework outillé.

## Ce que cette skill ne fait pas

Ne réinvente pas la vérification de dépendance (`security-audit`) ni l'isolation
(`sandbox-pretest`) — elle route dessus. Ne remplace pas le découpage léger "Stories
BMAD" existant, qui reste la valeur par défaut de ce socle.

## Télémétrie

En fin de skill, journalise une ligne (best-effort, n'affecte jamais le déroulé si la
commande échoue) :
`node .claude/hooks/lib/metrics.js "skill:bmad-method" "bmad-method" "<résumé court>"`
