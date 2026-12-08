# EXTENSIONS.md — registre des spécialisations optionnelles du socle

Possédé par le socle (propagé par `update-harnais`, comme `EVOLUTION.md`) — pas un
fichier d'état projet comme `SESSION.md`. Liste ce qui est **disponible**, jamais ce qui
est installé par défaut : chaque entrée reste une proposition ponctuelle faite par
`onboard-project` (stack/besoin détecté) ou `update-harnais` (rappel après mise à jour),
jamais une installation automatique décidée par une skill ou un hook à la place de
l'utilisateur — même invariant que la couche de garde (`EVOLUTION.md`).

Deux mécanismes coexistent délibérément, selon la nature de ce qui est proposé :
- **Plugin natif Claude Code** (marketplace, `.claude-plugin/plugin.json`) quand
  l'outil tiers en propose déjà un — pas de raison de réinventer un mécanisme
  d'installation que Claude Code fournit nativement.
- **Skill ou agent *gated*** (convention déjà établie par `graphify`/`agent-reach`)
  quand il ne s'agit que d'un repo/CLI tiers sans plugin natif — toujours routé vers
  `security-audit` + `sandbox-pretest` (ou un gating équivalent documenté par
  l'extension elle-même) avant toute installation réelle.

Les plugins globaux "modificateurs de session" (`caveman` : compression de tokens,
`ponytail` : réflexe de minimalisme de code) restent documentés dans `CLAUDE.md`, pas
ici — ils ne sont pas liés à un type de projet précis, contrairement aux entrées
ci-dessous.

| Extension | Mécanisme | Documentée dans | Déclenchée par | Gating | Statut |
|---|---|---|---|---|---|
| `graphify` | Skill + CLI tiers (Graphify-Labs/graphify) | `.claude/skills/graphify/SKILL.md` | `onboard-project` (repo volumineux/inconnu) + `graphify-check.js` (V1.16) | `security-audit` + `sandbox-pretest` | Disponible |
| `agent-reach` | Skill + CLI tiers (Panniantong/agent-reach) | `.claude/skills/agent-reach/SKILL.md` | Sur demande explicite | `security-audit` + `sandbox-pretest` + avertissement ToS/credentials | Disponible |
| `bmad-method` | Plugin natif Claude Code (marketplace) ou CLI npx (bmad-code-org/BMAD-METHOD) | `.claude/skills/bmad-method/SKILL.md` | `onboard-project` (plusieurs Stories détectées) + `update-harnais` | `security-audit` + `sandbox-pretest` | Disponible (V1.18) |
| `ecc-merge` | Agent dédié + repo tiers (affaan-m/ecc), sous-ensemble ciblé par défaut | `.claude/agents/ecc-merge.md` | `onboard-project` (stack web détectée) + `update-harnais` | `security-audit` + `sandbox-pretest` + confirmation explicite supplémentaire si scope "complet" (réserve V1.15 : mémoire à score de confiance, AgentShield continu) | Disponible (V1.18) |
| `herdr` | Runtime externe (binaire Rust, herdrdev/herdr) — pas de fusion dans `.claude/` | Note dans `CLAUDE.md` (infra hors périmètre skill/hook) | `onboard-project` (sessions longues anticipées) + `update-harnais` | Aucun gating `.claude/` — vérifier la provenance du script d'installation soi-même avant toute installation machine | Installé sur cette machine (V1.17) |

## Ajouter une future extension

Passe d'abord par `skill-builder` (nouvelle skill/agent, cohérente avec les conventions
existantes), ajoute ensuite une ligne ici — jamais l'inverse. Ce fichier décrit ce qui
existe, il ne décide rien tout seul : aucune logique n'y est exécutée, seul son contenu
est lu par `onboard-project`/`update-harnais` pour savoir quoi proposer.
