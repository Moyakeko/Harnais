#!/usr/bin/env node
// Tests du filet de sécurité de session-start-inject.js : session précédente sans
// checkpoint annoncée, session checkpointée ou reprise de la même session = silence.
const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const assert = require("assert");

const HOOK = path.join(__dirname, "..", "session-start-inject.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "session-start-test-"));
fs.mkdirSync(path.join(dir, ".claude"));
const sessionMd = path.join(dir, "SESSION.md");
fs.writeFileSync(sessionMd, "# état");

const ctx = (id) =>
  JSON.parse(
    spawnSync("node", [HOOK], { input: JSON.stringify({ session_id: id }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir } }).stdout
  ).hookSpecificOutput.additionalContext;

assert(!ctx("A").includes("SANS checkpoint"), "1er démarrage : pas d'alerte");
assert(!ctx("A").includes("SANS checkpoint"), "même session_id (resume) : pas d'alerte");
assert(ctx("B").includes("SANS checkpoint"), "A jamais checkpointée : alerte");
const t = new Date(Date.now() + 5000);
fs.utimesSync(sessionMd, t, t); // checkpoint de B
assert(!ctx("C").includes("SANS checkpoint"), "B checkpointée : pas d'alerte");
assert(fs.readFileSync(path.join(dir, ".claude", "session-log.md"), "utf8").includes("session C démarrée"));

// --- Transcript de la session précédente + onboarding autonome (V1.19)
const tdir = path.join(dir, "transcripts");
fs.mkdirSync(tdir);
fs.writeFileSync(path.join(tdir, "C.jsonl"), "{}"); // transcript de C (session précédente de D)
const ctx2 = (id, extra) =>
  JSON.parse(
    spawnSync("node", [HOOK], {
      input: JSON.stringify({ session_id: id, transcript_path: path.join(tdir, id + ".jsonl"), ...extra }),
      encoding: "utf8",
      env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    }).stdout
  ).hookSpecificOutput.additionalContext;
const old = new Date(Date.now() - 3600000);
fs.utimesSync(sessionMd, old, old); // SESSION.md plus ancien que le démarrage de C
const w = ctx2("D"); // C n'a jamais checkpointé
assert(w.includes("SANS checkpoint") && w.includes("C.jsonl") && w.includes("dernière activité 20"), "alerte avec transcript et heure de fin");
assert(!ctx("E-sans-harnais").includes("squelette") && !fs.existsSync(path.join(dir, "PROJECT.md")), "socle source (sans harnais.version) : aucun PROJECT.md créé");
fs.writeFileSync(path.join(dir, ".claude", "harnais.version"), "{}");
fs.writeFileSync(path.join(dir, "package.json"), "{}");
fs.writeFileSync(path.join(dir, "pnpm-lock.yaml"), "");
assert(ctx("F").includes("squelette"), "socle installé sans PROJECT.md : squelette signalé");
const pm = fs.readFileSync(path.join(dir, "PROJECT.md"), "utf8");
assert(pm.includes("généré automatiquement") && pm.includes("Node") && pm.includes("pnpm"), "PROJECT.md créé avec stack + gestionnaire détectés");
assert(ctx("F2").includes("squelette"), "tant que le squelette n'est pas complété : rappel constant");
fs.writeFileSync(path.join(dir, "PROJECT.md"), "# vrai PROJECT.md rempli par l'utilisateur");
assert(!ctx("G").includes("squelette"), "PROJECT.md complété : silence, jamais écrasé");
assert(fs.readFileSync(path.join(dir, "PROJECT.md"), "utf8").startsWith("# vrai"), "PROJECT.md existant non écrasé");
console.log("tests OK");
