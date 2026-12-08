# SESSION.md — état actuel (pointeur, pas journal)

> Injecté automatiquement au démarrage de chaque session (hook `SessionStart`).
> Mis à jour via la skill `session-checkpoint`. Reste court (budget contexte : voir
> `.claude/hooks/tests/test-startup-budget.js`) ; l'historique vit dans
> `.claude/session-log.md` (hors git) et `SOURCES.md`.

## Niveau / statut actuel

**V1.19 publiée (`v1.19`).** Lot groupé en un commit (écart assumé à l'invariant 4, voir SOURCES.md).

V1.19 contient : agent `reader` (Haiku, lecture), `MAP.md` (carte du repo, règle dans
CLAUDE.md), allègement du contexte (`CLAUDE.md` 26→15 Ko, texte intégral dans `DETAILS.md`),
filet anti-session-coupée + onboarding autonome (`session-start-inject.js`), skill
`lessons-harvest` (19e) + registre `~/.claude/harnais-projects.txt`, réglage `autoUpdate`
(off/notify/apply), mini-boucles de vérification + longs textes par sections (`dev-cycle`),
paragraphe « Esprit des règles » (garde-fous, pas bridage de la réflexion).

## En cours / bloqué

Rien de bloquant. V1.19 publiée après vérification (9 suites OK, A/B réel, relecture anti-contradictions).

## Prochaines étapes

1. Mettre à jour les projets installés (`update-harnais`) ; premier lancement réel de `lessons-harvest`.
2. Tests réels jamais faits : `reader`, `lessons-harvest`, onboarding autonome, reprise après
   session coupée (transcript), `autoUpdate=apply`, `ecc-merge`, `bmad-method`, `agent-reach`.
3. Mesurer le coût réel au démarrage : le % de crédits n'est pas mesurable depuis le socle
   (voir SOURCES.md V1.19) — comparer `five_hour.used_percentage` du snapshot avant/après le
   1er message.

## Limites connues

- Le hook de garde est un anti-accident, pas un anti-adversaire.
- Faux positif : un message de commit contenant ` : ` est lu comme `:refspec` — retirer ce
  motif, séparer commit et push.
- `.claude/statusline-snapshot.json.tmp-*` n'est pas ignoré par git : ne pas le commiter.
- Les consignes (MAP.md, mini-boucles, onboarding, reprise) sont des instructions, pas des
  mécanismes : rien ne force Claude à les suivre.

## Dernier checkpoint

2026-12-08 — V1.19 publiée (commit + tag v1.19 + push). Session : b660d987-9094-436f-8fd3-07062d6f81bc. Checkpoints antérieurs : `.claude/session-log.md`.
