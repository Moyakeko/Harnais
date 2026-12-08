#!/usr/bin/env node
// Budget de contexte au démarrage : ce que le socle injecte à CHAQUE session
// (CLAUDE.md, SESSION.md, descriptions de skills/agents) + l'avertissement dynamique du hook.
// Cible utilisateur : <= 5 % du contexte. Hypothèse prudente : fenêtre de 200k tokens
// (10k tokens) et ~3,3 octets/token en français UTF-8 => ~33 000 octets. La part de la
// config native de Claude Code n'est pas comptée ici (hors contrôle du socle).
// Le % de crédits n'est pas mesurable depuis un test : seul le volume d'entrée l'est.
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const assert = require("assert");

const ROOT = path.join(__dirname, "..", "..", "..");
// Dans un projet installé, CLAUDE.md/SESSION.md contiennent du contenu utilisateur : budget non applicable.
if (fs.existsSync(path.join(ROOT, ".claude", "harnais.version"))) {
  console.log("skip : projet installé (budget du socle source uniquement)");
  process.exit(0);
}
const BUDGET_STATIC = 31000; // fichiers injectés + descriptions
const BUDGET_DYNAMIC = 2000; // avertissements du hook (session coupée + onboarding)
const size = (f) => Buffer.byteLength(fs.readFileSync(path.join(ROOT, f), "utf8"));
const descs = (dir, file) =>
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).reduce((n, e) => {
    const f = file ? path.join(dir, e.name, file) : path.join(dir, e.name);
    if (file ? !e.isDirectory() : !e.name.endsWith(".md")) return n;
    const m = fs.readFileSync(path.join(ROOT, f), "utf8").match(/^description: (.*)$/m);
    return n + (m ? Buffer.byteLength(m[1]) : 0);
  }, 0);

const parts = {
  "CLAUDE.md": size("CLAUDE.md"),
  "SESSION.md": size("SESSION.md"),
  "descriptions skills": descs(".claude/skills", "SKILL.md"),
  "descriptions agents": descs(".claude/agents"),
};
const total = Object.values(parts).reduce((a, b) => a + b, 0);
console.log(parts, "total", total, "/", BUDGET_STATIC, `(~${Math.round(total / 3.3)} tokens)`);
assert(total <= BUDGET_STATIC, `injection statique ${total} > budget ${BUDGET_STATIC} : condense avant d'ajouter`);

// Pire cas dynamique : session précédente non checkpointée + onboarding manquant.
const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "budget-"));
fs.mkdirSync(path.join(dir, ".claude"));
fs.writeFileSync(path.join(dir, ".claude", "harnais.version"), "{}");
fs.writeFileSync(path.join(dir, ".claude", "session-open.json"), JSON.stringify({ session_id: "prev", started: Date.now() - 1000 }));
const out = spawnSync("node", [path.join(__dirname, "..", "session-start-inject.js")], {
  input: JSON.stringify({ session_id: "now", transcript_path: path.join(dir, "now.jsonl") }),
  encoding: "utf8",
  env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
}).stdout;
const ctx = JSON.parse(out).hookSpecificOutput.additionalContext;
const dynamic = Buffer.byteLength(ctx);
assert(ctx.includes("SANS checkpoint") && ctx.includes("squelette"), "le pire cas doit être déclenché");
assert(dynamic <= BUDGET_DYNAMIC, `injection dynamique ${dynamic} > ${BUDGET_DYNAMIC}`);
console.log("dynamique (hors SESSION.md)", dynamic, "/", BUDGET_DYNAMIC);
console.log("budget OK");
