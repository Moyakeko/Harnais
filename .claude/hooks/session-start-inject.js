#!/usr/bin/env node
/**
 * SessionStart hook — injecte le contenu de SESSION.md comme contexte
 * additionnel au (re)démarrage d'une session, pour que Claude sache où on en
 * est sans dépendre du fait qu'il pense à aller lire le fichier lui-même.
 * Injecte aussi le session ID courant : les entrées de .claude/session-log.md
 * le reportent, pour pouvoir retrouver la conversation d'origine d'un
 * changement (claude --resume) même des semaines plus tard.
 * Filet de sécurité (V1.19) : note chaque démarrage de session dans
 * .claude/session-open.json + une ligne dans session-log.md. Au démarrage suivant,
 * si SESSION.md n'a pas été modifié depuis (aucun checkpoint) alors que la session
 * précédente a démarré, on l'annonce — sinon une session coupée sans checkpoint
 * ferait repartir la suivante sur un SESSION.md périmé.
 * Ne bloque rien : si SESSION.md est absent ou illisible, on
 * injecte seulement le session ID et la session démarre normalement.
 */

const fs = require("fs");
const path = require("path");
const { logMetric } = require("./lib/metrics");

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(""));
  });
}

// Projet où le socle est installé (harnais.version) mais jamais onboardé : le socle source
// n'a pas harnais.version, donc il n'est jamais concerné.
const AUTO_MARK = "généré automatiquement";

// Détection minimale de la stack (manifestes + lockfile), sans rien exécuter.
function detectStack(dir) {
  const has = (f) => fs.existsSync(path.join(dir, f));
  const pick = (pairs) => (pairs.find(([f]) => has(f)) || [])[1];
  const stacks = [
    has("package.json") && "Node (package.json)",
    (has("requirements.txt") || has("pyproject.toml") || has("Pipfile") || fs.readdirSync(dir).some((f) => f.endsWith(".py"))) && "Python",
    has("Cargo.toml") && "Rust (Cargo.toml)",
    has("go.mod") && "Go (go.mod)",
    has("pom.xml") && "Java (pom.xml)",
  ].filter(Boolean);
  const pm = pick([
    ["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lockb", "bun"], ["package-lock.json", "npm"],
    ["uv.lock", "uv"], ["poetry.lock", "poetry"], ["Pipfile.lock", "pipenv"], ["requirements.txt", "pip"],
  ]);
  return { stack: stacks.join(", ") || "non détectée (repo vide ou stack inconnue)", pm: pm || "non détecté" };
}

// Mémoire du projet garantie, indépendamment de Claude : un PROJECT.md minimal est écrit si
// le socle est installé (harnais.version) mais jamais onboardé. Mesuré : sans cela, les
// modèles ignorent la simple consigne d'onboarder (SOURCES.md V1.19). Le socle source n'a
// pas harnais.version, donc il n'est jamais concerné. Fail-open.
function onboardingReminder(projectDir) {
  try {
    if (!fs.existsSync(path.join(projectDir, ".claude", "harnais.version"))) return "";
    const file = path.join(projectDir, "PROJECT.md");
    if (!fs.existsSync(file)) {
      const { stack, pm } = detectStack(projectDir);
      fs.writeFileSync(
        file,
        `# PROJECT.md — ${AUTO_MARK} (à compléter)

` +
          `- Nature : à confirmer (devoir/TP noté, projet perso, service réel)
` +
          `- Stack détectée : ${stack}
` +
          `- Gestionnaire de paquets : ${pm}
` +
          `- Contraintes (deadline, exigences) : à confirmer
` +
          `- Utilisateurs/données réels : à confirmer
` +
          `- Déploiement : à définir
`
      );
    } else if (!fs.readFileSync(file, "utf8").includes(AUTO_MARK)) return "";
    return `PROJECT.md a été ${AUTO_MARK} (squelette) : complète-le avec la skill onboard-project dès que le contexte le permet (remplace les « à confirmer », une seule question groupée au plus), sans bloquer la demande de l'utilisateur.\n\n`;
  } catch (err) {
    return "";
  }
}

// Fail-open : toute erreur fs est ignorée, la session démarre normalement.
function trackSessionStart(projectDir, sessionFile, sessionId, currentTranscript) {
  const markerFile = path.join(projectDir, ".claude", "session-open.json");
  let warning = "";
  try {
    let prev = null;
    try {
      prev = JSON.parse(fs.readFileSync(markerFile, "utf8"));
    } catch (err) {}
    // Même session_id = reprise/compact de la même session : rien à signaler ni à réécrire.
    if (prev && prev.session_id === sessionId) return "";
    if (prev && prev.started) {
      let checkpointed = false;
      try {
        checkpointed = fs.statSync(sessionFile).mtimeMs >= prev.started;
      } catch (err) {}
      if (!checkpointed) {
        // Le transcript de la session précédente vit à côté de celui de la courante.
        const prevTranscript =
          prev.transcript_path ||
          (currentTranscript ? path.join(path.dirname(currentTranscript), prev.session_id + ".jsonl") : null);
        let endedAt = "inconnue";
        try {
          endedAt = new Date(fs.statSync(prevTranscript).mtimeMs).toISOString();
        } catch (err) {}
        warning =
          `⚠ La session précédente (${prev.session_id}, démarrée le ${new Date(prev.started).toISOString()}, ` +
          `dernière activité ${endedAt}) s'est terminée SANS checkpoint : SESSION.md est peut-être en retard. ` +
          `Avant de traiter la demande : interroge son transcript (${prevTranscript || "introuvable"} — lis ` +
          `seulement la fin du fichier, ou délègue l'extraction à l'agent reader) pour retrouver la demande en ` +
          `cours, les fichiers touchés et l'étape inachevée, croise avec git status/diff/log, puis fais un ` +
          `checkpoint (skill session-checkpoint) et reprends depuis là. Dis-le à l'utilisateur en une phrase.

`;
      }
    }
    const now = Date.now();
    fs.mkdirSync(path.dirname(markerFile), { recursive: true });
    fs.writeFileSync(markerFile, JSON.stringify({ session_id: sessionId, started: now, transcript_path: currentTranscript || null }));
    fs.appendFileSync(
      path.join(projectDir, ".claude", "session-log.md"),
      `
- ${new Date(now).toISOString()} — session ${sessionId} démarrée (marqueur de filet de sécurité)
`
    );
  } catch (err) {}
  return warning;
}

async function main() {
  let payload = {};
  try {
    const raw = await readStdin();
    payload = JSON.parse(raw || "{}");
  } catch (err) {
    payload = {};
  }

  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const sessionFile = path.join(projectDir, "SESSION.md");

  let content = "";
  try {
    content = fs.readFileSync(sessionFile, "utf8");
  } catch (err) {
    // Pas de SESSION.md : on injecte quand même le session ID ci-dessous.
  }

  const sessionId = payload.session_id || "inconnu";
  const warning = trackSessionStart(projectDir, sessionFile, sessionId, payload.transcript_path) + onboardingReminder(projectDir);
  // Texte constant exprès : un ID de session ici changerait le message à chaque session et
  // invaliderait le cache de prompt (mesuré : ~12k tokens réécrits à chaque démarrage).
  const header =
    `Session courante : l'ID figure dans la dernière ligne « démarrée » de ` +
    `.claude/session-log.md — à reporter dans toute entrée que tu y ajoutes (skill session-checkpoint).\n\n`;

  process.stdout.write(
    JSON.stringify({
      continue: true,
      suppressOutput: true,
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        // Stable d'abord : le volatil (alertes, session ID) en fin garde le cache de prompt.
        additionalContext: content + "\n\n" + warning + header,
      },
    })
  );
  logMetric("hook:session-start-inject", "session-start", content ? "SESSION.md injecté" : "SESSION.md absent");
  process.exit(0);
}

main();
