#!/usr/bin/env node
/**
 * apply.js — moteur d'installation/mise à jour du socle Harnais sur un projet.
 *
 * Usage : node apply.js --source <socle extrait> --target <projet> --commit <sha> --tag <vX.Y>
 *
 * Invoqué par install.ps1 / install.sh (bootstraps minces : ils téléchargent et
 * extraient, toute la logique vit ici — une seule implémentation de la fusion,
 * et Node écrit tout en UTF-8 sans BOM quel que soit le shell appelant).
 *
 * Principes (voir EVOLUTION.md, « couche distribution ») :
 * - Fusion ADDITIVE : l'existant d'un projet (autre méthode type BMAD/GSD,
 *   hooks ou permissions propres) n'est jamais supprimé ni réécrit — le socle
 *   s'ajoute à côté, entre marqueurs idempotents.
 * - L'état résultant n'est jamais plus faible que le socle : deny = union,
 *   disableBypassPermissionsMode forcé à "disable".
 * - Avant tout écrasement/fusion d'un fichier pré-existant : sauvegarde
 *   <fichier>.harnais-bak, créée une seule fois (l'état pré-socle d'origine
 *   est préservé même après N réinstallations).
 * - Relancer l'installation = mise à jour (remplacement entre marqueurs,
 *   comparaison de contenu avant toute écriture).
 *
 * Zéro dépendance npm — fs/path uniquement, comme les hooks du socle.
 */

"use strict";

const fs = require("fs");
const path = require("path");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

const sourceDir = arg("source");
const targetDir = arg("target");
const commit = arg("commit") || "inconnu";
const tagArg = arg("tag");

// Numéro de version : dérivé du tag git réellement résolu par install.ps1/install.sh
// (--tag <vX.Y>) — c'est CE tag qui a été téléchargé et exécuté, donc la seule source
// fiable. Jamais une constante à bumper à la main : V1.13 a été taguée sans que cette
// constante soit remontée, et apply.js a continué à réécrire "1.12" indéfiniment dans
// les projets cibles malgré le tag publié (voir EVOLUTION.md invariant 4). Repli sur
// le fichier VERSION à la racine du socle uniquement quand aucun tag n'a été résolu
// (mode dev local HARNAIS_SOURCE_DIR, ou repli sur une branche sans tag).
function resolveVersion(tag, srcDir) {
  if (tag && /^v\d+\.\d+$/.test(tag)) return tag.slice(1);
  try {
    return fs.readFileSync(path.join(srcDir || ".", "VERSION"), "utf8").trim();
  } catch (e) {
    fail("version introuvable : ni --tag résolu ni fichier VERSION à la racine du socle.");
  }
}

const VERSION = resolveVersion(tagArg, sourceDir);

// Marqueurs d'idempotence. Le start porte la version (informatif) mais la
// détection est tolérante à son changement — sinon une mise à jour ne
// retrouverait jamais le bloc posé par la version précédente.
const CLAUDE_START = `<!-- harnais:core v${VERSION} start -->`;
const CLAUDE_END = `<!-- harnais:core end -->`;
const CLAUDE_START_RE = /<!--\s*harnais:core\b[^>]*start\s*-->/;
const GITIGNORE_START = "# >>> harnais:guard start";
const GITIGNORE_END = "# <<< harnais:guard end";

// Ce que l'installeur pose dans le .gitignore du projet (section sécurité
// uniquement — le bruit par stack appartient au projet, voir plus bas).
const GITIGNORE_GUARD_BODY = `# Secrets — jamais versionnés (le socle les bloque aussi en lecture)
.env
.env.*
!.env.example
*.pem
*.key
*.pfx
*.p12
secrets/
credentials*.json
# Historique local Claude Code (extraits bruts de transcript, potentiellement sensibles)
.claude/session-log.md
# Config Claude Code propre à la machine
.claude/settings.local.json
# État local du hook de notification desktop (timestamps/compteurs par session)
.claude/notify-state.json
# État local des watchdogs (snapshot statusline + flags de seuils)
.claude/statusline-snapshot.json
.claude/watchdog-state.json
# État local du hook update-check.js (throttle 24h, dernier tag connu)
.claude/harnais-update-check.json
# État local du hook graphify-check.js (throttle 7 jours du dernier rappel affiché)
.claude/harnais-graphify-check.json
# Télémétrie locale du socle (V1.10) — grossit vite, voulu, voir CLAUDE.md
.claude/harnais-metrics.jsonl`;

// Bruit par stack — ajouté hors marqueurs, uniquement à la création d'un
// .gitignore neuf (ensuite c'est au projet de le faire vivre).
const GITIGNORE_STACK_NOISE = `# Dépendances / bruit (à adapter à la stack)
node_modules/
__pycache__/
venv/
.venv/
target/
dist/
build/`;

// ---------------------------------------------------------------------------
// Aides
// ---------------------------------------------------------------------------

const summary = [];
function report(status, file) {
  summary.push(`  [${status}] ${file}`);
}

function fail(msg) {
  process.stderr.write(`apply.js ERREUR : ${msg}\n`);
  process.exit(1);
}

function readText(p) {
  return fs.readFileSync(p, "utf8");
}

// Comparaison tolérante aux fins de ligne : un même fichier extrait d'un
// tarball (LF) ou d'un checkout Windows (CRLF) doit compter comme identique.
function sameText(a, b) {
  return a.replace(/\r\n/g, "\n") === b.replace(/\r\n/g, "\n");
}

// EOL dominant d'un texte existant — les blocs insérés l'adoptent pour ne pas
// produire de fichiers mixtes.
function eolOf(text) {
  const crlf = (text.match(/\r\n/g) || []).length;
  const lf = (text.match(/(?<!\r)\n/g) || []).length;
  return crlf > lf ? "\r\n" : "\n";
}

function withEol(text, eol) {
  return text.replace(/\r\n/g, "\n").split("\n").join(eol);
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

// Sauvegarde unique : le .harnais-bak d'origine n'est jamais réécrasé.
function backupOnce(p) {
  const bak = `${p}.harnais-bak`;
  if (!fs.existsSync(bak)) fs.copyFileSync(p, bak);
}

// Diff ligne-à-ligne (LCS classique, sans dépendance) — affiché AVANT chaque
// écriture d'un fichier déjà existant, pour que la mise à jour reste
// transparente sans bloquer sur une confirmation (installeurs utilisables
// non-interactivement). Purement additif : n'affecte ni l'écriture elle-même,
// ni les sauvegardes .harnais-bak, ni le résumé final.
function diffLines(oldText, newText) {
  const a = oldText.replace(/\r\n/g, "\n").split("\n");
  const b = newText.replace(/\r\n/g, "\n").split("\n");
  const n = a.length;
  const m = b.length;
  const lcs = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ t: " ", l: a[i] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      ops.push({ t: "-", l: a[i] });
      i++;
    } else {
      ops.push({ t: "+", l: b[j] });
      j++;
    }
  }
  while (i < n) ops.push({ t: "-", l: a[i++] });
  while (j < m) ops.push({ t: "+", l: b[j++] });
  return ops;
}

const DIFF_CONTEXT = 1;

function printDiff(rel, oldText, newText) {
  if (sameText(oldText, newText)) return;
  const ops = diffLines(oldText, newText);
  const lines = [`--- ${rel} (actuel)`, `+++ ${rel} (nouveau)`];
  let i = 0;
  while (i < ops.length) {
    if (ops[i].t === " ") {
      i++;
      continue;
    }
    const start = Math.max(0, i - DIFF_CONTEXT);
    let end = i;
    while (end < ops.length && ops[end].t !== " ") end++;
    end = Math.min(ops.length, end + DIFF_CONTEXT);
    for (let k = start; k < end; k++) lines.push(`${ops[k].t}${ops[k].l}`);
    lines.push("  …");
    i = end;
    while (i < ops.length && ops[i].t === " ") i++;
  }
  process.stdout.write(lines.slice(0, -1).join("\n") + "\n\n");
}

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Catégorie a — fichiers possédés par le socle (copie, écrasement contrôlé)
// ---------------------------------------------------------------------------

function installOwned(src, dst, rel) {
  if (!fs.existsSync(dst)) {
    ensureDir(path.dirname(dst));
    fs.copyFileSync(src, dst);
    report("créé", rel);
    return;
  }
  if (sameText(readText(src), readText(dst))) {
    report("identique", rel);
    return;
  }
  printDiff(rel, readText(dst), readText(src));
  backupOnce(dst);
  fs.copyFileSync(src, dst);
  report("remplacé (+.harnais-bak)", rel);
}

// ---------------------------------------------------------------------------
// Catégorie c — fusion additive entre marqueurs (CLAUDE.md, .gitignore)
// ---------------------------------------------------------------------------

function mergeMarkedBlock(dst, rel, block, startRe, endMarker, freshExtra) {
  if (!fs.existsSync(dst)) {
    const body = freshExtra ? `${block}\n\n${freshExtra}\n` : `${block}\n`;
    fs.writeFileSync(dst, body);
    report("créé", rel);
    return;
  }
  const existing = readText(dst);
  const eol = eolOf(existing);
  const startMatch = existing.match(startRe);
  if (startMatch) {
    const startIdx = startMatch.index;
    const endIdx = existing.indexOf(endMarker, startIdx);
    if (endIdx === -1) fail(`${rel} : marqueur de début trouvé sans marqueur de fin — fichier à réparer à la main.`);
    const updated =
      existing.slice(0, startIdx) + withEol(block, eol) + existing.slice(endIdx + endMarker.length);
    if (sameText(updated, existing)) {
      report("identique", rel);
    } else {
      printDiff(rel, existing, updated);
      fs.writeFileSync(dst, updated);
      report("mis à jour (bloc harnais)", rel);
    }
    return;
  }
  // Fichier pré-existant sans bloc socle (autre méthode déjà en place) :
  // on ajoute à la fin, on ne touche à rien d'autre.
  const sep = existing.endsWith("\n") || existing.endsWith("\r\n") ? eol : eol + eol;
  const merged = existing + sep + withEol(block, eol) + eol;
  printDiff(rel, existing, merged);
  backupOnce(dst);
  fs.writeFileSync(dst, merged);
  report("fusionné (bloc ajouté, +.harnais-bak)", rel);
}

// ---------------------------------------------------------------------------
// Catégorie c — fusion JSON de .claude/settings.json
// ---------------------------------------------------------------------------

function mergeSettings(srcPath, dstPath) {
  const rel = ".claude/settings.json";
  const socle = JSON.parse(readText(srcPath));
  if (!fs.existsSync(dstPath)) {
    ensureDir(path.dirname(dstPath));
    fs.copyFileSync(srcPath, dstPath);
    report("créé", rel);
    return;
  }
  let existing;
  try {
    existing = JSON.parse(readText(dstPath));
  } catch (e) {
    fail(`${rel} du projet n'est pas un JSON valide (${e.message}) — répare-le avant d'installer le socle.`);
  }
  const before = JSON.stringify(existing);
  const beforePretty = JSON.stringify(existing, null, 2);

  // Hooks : append par événement, clé d'idempotence = chaîne `command`.
  existing.hooks = existing.hooks || {};
  for (const [event, socleEntries] of Object.entries(socle.hooks || {})) {
    existing.hooks[event] = existing.hooks[event] || [];
    const commands = new Set(
      existing.hooks[event].flatMap((e) => (e.hooks || []).map((h) => h.command))
    );
    for (const entry of socleEntries) {
      const cmds = (entry.hooks || []).map((h) => h.command);
      if (!cmds.every((c) => commands.has(c))) existing.hooks[event].push(entry);
    }
  }

  // Statusline : posée seulement si le projet n'en a pas déjà une — c'est le
  // capteur des watchdogs, mais on n'écrase jamais un affichage choisi par le
  // projet (fusion additive). Sans elle, les watchdogs restent silencieux
  // (pas de snapshot) : dégradation douce, signalée à l'installation.
  if (socle.statusLine && !existing.statusLine) {
    existing.statusLine = socle.statusLine;
  } else if (socle.statusLine && existing.statusLine) {
    const same = JSON.stringify(existing.statusLine) === JSON.stringify(socle.statusLine);
    if (!same) report("statusLine existante conservée — les watchdogs contexte/crédits resteront inactifs sans le capteur du socle", rel);
  }

  // Permissions : deny = union (jamais de retrait), anti-bypass forcé.
  existing.permissions = existing.permissions || {};
  const deny = new Set(existing.permissions.deny || []);
  for (const rule of (socle.permissions && socle.permissions.deny) || []) deny.add(rule);
  existing.permissions.deny = [...deny];
  if (existing.permissions.disableBypassPermissionsMode !== "disable") {
    if (existing.permissions.disableBypassPermissionsMode !== undefined) {
      report("ATTENTION : disableBypassPermissionsMode ramené à \"disable\" (garantie du socle)", rel);
    }
    existing.permissions.disableBypassPermissionsMode = "disable";
  }

  if (JSON.stringify(existing) === before) {
    report("identique", rel);
    return;
  }
  const afterPretty = JSON.stringify(existing, null, 2);
  printDiff(rel, beforePretty, afterPretty);
  backupOnce(dstPath);
  fs.writeFileSync(dstPath, afterPretty + "\n");
  report("fusionné (+.harnais-bak)", rel);
}

// ---------------------------------------------------------------------------
// Programme principal
// ---------------------------------------------------------------------------

if (!sourceDir || !targetDir) fail("usage : node apply.js --source <dir> --target <dir> [--commit <sha>] [--tag <vX.Y>]");
if (!fs.existsSync(path.join(sourceDir, ".claude", "settings.json")) || !fs.existsSync(path.join(sourceDir, "CLAUDE.md")))
  fail(`source invalide (${sourceDir}) : .claude/settings.json ou CLAUDE.md introuvable.`);
if (!fs.existsSync(targetDir)) fail(`cible introuvable : ${targetDir}`);
if (path.resolve(sourceDir) === path.resolve(targetDir))
  fail("source et cible identiques — lance l'installation depuis le dossier du projet, pas depuis le socle.");

// Mesuré AVANT toute écriture : un projet non vide a pu commiter des secrets
// avant que le socle (et son .gitignore) n'existe — l'installeur ne peut pas
// auditer ça lui-même, mais il doit le dire.
const preexistingProject = fs.readdirSync(targetDir).some((n) => n !== ".git");

// a) Socle-owned : hooks (tests inclus), skills, agents, EVOLUTION.md, EXTENSIONS.md.
for (const dir of [".claude/hooks", ".claude/skills", ".claude/agents"]) {
  const abs = path.join(sourceDir, dir);
  if (!fs.existsSync(abs)) continue;
  for (const file of listFiles(abs)) {
    const rel = path.relative(sourceDir, file).split(path.sep).join("/");
    installOwned(file, path.join(targetDir, rel), rel);
  }
}
installOwned(path.join(sourceDir, "EVOLUTION.md"), path.join(targetDir, "EVOLUTION.md"), "EVOLUTION.md");
installOwned(path.join(sourceDir, "EXTENSIONS.md"), path.join(targetDir, "EXTENSIONS.md"), "EXTENSIONS.md");
installOwned(path.join(sourceDir, "DETAILS.md"), path.join(targetDir, "DETAILS.md"), "DETAILS.md");

// b) Create-only : SESSION.md depuis le template (jamais écrasé — c'est l'état
// réel d'un projet en cours).
const sessionDst = path.join(targetDir, "SESSION.md");
if (fs.existsSync(sessionDst)) {
  report("conservé (existe déjà)", "SESSION.md");
} else {
  fs.copyFileSync(path.join(sourceDir, "templates", "SESSION.md"), sessionDst);
  report("créé", "SESSION.md");
}

// b) Create-only : MONITORING.csv depuis le template (jamais écrasé — journal
// d'événements alimenté ensuite par la skill harnais-stats, en mode automatique
// ou interactif selon le cas — voir SKILL.md).
const monitoringDst = path.join(targetDir, "MONITORING.csv");
if (fs.existsSync(monitoringDst)) {
  report("conservé (existe déjà)", "MONITORING.csv");
} else {
  fs.copyFileSync(path.join(sourceDir, "templates", "MONITORING.csv"), monitoringDst);
  report("créé", "MONITORING.csv");
}

// b) Create-only : LESSONS.md depuis le template (jamais écrasé — mémoire
// project-local versionnée avec git, V1.15, alimentée ensuite par
// session-checkpoint).
const lessonsDst = path.join(targetDir, "LESSONS.md");
if (fs.existsSync(lessonsDst)) {
  report("conservé (existe déjà)", "LESSONS.md");
} else {
  fs.copyFileSync(path.join(sourceDir, "templates", "LESSONS.md"), lessonsDst);
  report("créé", "LESSONS.md");
}

// c) Fusions additives.
const claudeBlock = `${CLAUDE_START}\n${readText(path.join(sourceDir, "CLAUDE.md")).replace(/\r\n/g, "\n").trimEnd()}\n${CLAUDE_END}`;
mergeMarkedBlock(path.join(targetDir, "CLAUDE.md"), "CLAUDE.md", claudeBlock, CLAUDE_START_RE, CLAUDE_END, null);

const gitignoreBlock = `${GITIGNORE_START}\n${GITIGNORE_GUARD_BODY}\n${GITIGNORE_END}`;
mergeMarkedBlock(
  path.join(targetDir, ".gitignore"),
  ".gitignore",
  gitignoreBlock,
  new RegExp(GITIGNORE_START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  GITIGNORE_END,
  GITIGNORE_STACK_NOISE
);

mergeSettings(path.join(sourceDir, ".claude", "settings.json"), path.join(targetDir, ".claude", "settings.json"));

// Version installée — base des futures mises à jour. Lue AVANT écrasement : sert à
// distinguer une mise à jour (bannière "vX → vY") d'une première installation, et à
// savoir si un rappel de redémarrage de session est pertinent (skill update-harnais).
const versionPath = path.join(targetDir, ".claude", "harnais.version");
const hadVersion = fs.existsSync(versionPath);
let previousVersion = null;
if (hadVersion) {
  try {
    previousVersion = JSON.parse(readText(versionPath)).version || null;
  } catch (e) {
    previousVersion = null; // fichier corrompu : traité comme une transition inconnue.
  }
}
const versionInfo = { version: VERSION, installedAt: new Date().toISOString(), commit };
fs.writeFileSync(versionPath, JSON.stringify(versionInfo) + "\n");
report(hadVersion ? "mis à jour" : "écrit", ".claude/harnais.version");

let banner;
if (!hadVersion) {
  banner = `Socle Harnais v${VERSION} (${commit}) — installation dans ${targetDir}`;
} else if (previousVersion === VERSION) {
  banner = `Socle Harnais v${VERSION} (${commit}) — déjà à jour dans ${targetDir} (fichiers revérifiés)`;
} else {
  banner = `Socle Harnais : mise à jour v${previousVersion || "?"} → v${VERSION} (${commit}) dans ${targetDir}`;
}
process.stdout.write(`${banner}\n`);
process.stdout.write(summary.join("\n") + "\n\n");
process.stdout.write(
  "Prochaines étapes :\n" +
    "  1. Ouvre Claude Code dans ce dossier : l'onboarding se lance tout seul (PROJECT.md).\n" +
    "  2. Smoke test du socle : node .claude/hooks/tests/test-guard.js\n" +
    (preexistingProject
      ? '  3. Projet existant détecté : lance "security-audit" dans Claude Code —\n' +
        "     le .gitignore posé par le socle n'agit que pour l'avenir. Si des secrets\n" +
        "     ont pu être commités avant l'installation, vérifie aussi l'historique git.\n"
      : "") +
    (hadVersion
      ? "  4. Si une session Claude Code tourne déjà sur ce projet, redémarre-la —\n" +
        "     hooks et settings.json ne se rechargent qu'au démarrage d'une session.\n"
      : "")
);
