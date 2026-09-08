#!/usr/bin/env node
// Install the pi-agent-builder skill into an agent skill directory.
//
// Usage:
//   pi-agent-builder            # install to ~/.claude/skills/pi-agent-builder
//   pi-agent-builder --to <dir> # install to <dir>/pi-agent-builder
//   pi-agent-builder --force    # overwrite an existing install
//
// The target layout is a STANDARD skill directory: a folder containing
// SKILL.md / PROTOCOL.md / AGENTS.md (+ references/templates/benchmark).
// Any agent that reads the Markdown protocol from its skill dir can invoke it.
//
// Design note: the package files ARE the skill — we copy from the package root
// to the target dir, so there is exactly one source of truth.

import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const SKILL_NAME = "pi-agent-builder";

// Directories copied from the package root into the skill dir.
const COPY_DIRS = ["references", "templates", "benchmark/tasks", "adapters"];
const COPY_FILES = ["SKILL.md", "PROTOCOL.md", "AGENTS.md"];

function parseArgs(argv) {
  const args = { to: null, force: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--to") args.to = argv[++i];
    else if (argv[i] === "--force") args.force = true;
  }
  return args;
}

function defaultTarget() {
  // Claude Code user-level skill dir. Override with --to for other agents.
  return join(homedir(), ".claude", "skills");
}

function main() {
  const { to, force } = parseArgs(process.argv.slice(2));
  const base = to ? resolve(to) : defaultTarget();
  const target = join(base, SKILL_NAME);

  if (existsSync(target)) {
    if (!force) {
      console.error(`[pi-agent-builder] Target already exists: ${target}`);
      console.error(`  Use --force to overwrite.`);
      process.exit(1);
    }
    rmSync(target, { recursive: true, force: true });
  }

  mkdirSync(target, { recursive: true });

  for (const f of COPY_FILES) {
    const src = join(PACKAGE_ROOT, f);
    cpSync(src, join(target, f));
  }
  for (const d of COPY_DIRS) {
    const src = join(PACKAGE_ROOT, d);
    if (existsSync(src)) cpSync(src, join(target, d), { recursive: true });
  }

  const installedFiles = [
    ...COPY_FILES,
    ...COPY_DIRS,
  ];
  const missing = installedFiles.filter((p) => !existsSync(join(target, p)));
  if (missing.length) {
    console.error(`[pi-agent-builder] WARNING: some pieces missing after copy: ${missing.join(", ")}`);
  }

  console.log(`[pi-agent-builder] Installed skill to: ${target}`);
  console.log(`[pi-agent-builder] SKILL.md: ${existsSync(join(target, "SKILL.md")) ? "OK" : "MISSING"}`);
  console.log(`[pi-agent-builder] PROTOCOL.md: ${existsSync(join(target, "PROTOCOL.md")) ? "OK" : "MISSING"}`);
  console.log(`[pi-agent-builder] AGENTS.md: ${existsSync(join(target, "AGENTS.md")) ? "OK" : "MISSING"}`);
  console.log(`[pi-agent-builder] adapters/: ${existsSync(join(target, "adapters")) ? "OK" : "MISSING"}`);
  console.log(`[pi-agent-builder] references/: ${existsSync(join(target, "references")) ? "OK" : "MISSING"}`);
  console.log(`[pi-agent-builder] templates/: ${existsSync(join(target, "templates")) ? "OK" : "MISSING"}`);
  console.log(`[pi-agent-builder] benchmark/tasks/: ${existsSync(join(target, "benchmark/tasks")) ? "OK" : "MISSING"}`);
  console.log("");
  console.log(`[pi-agent-builder] Done. Restart Claude Code, then invoke with /${SKILL_NAME}.`);
}

main();
