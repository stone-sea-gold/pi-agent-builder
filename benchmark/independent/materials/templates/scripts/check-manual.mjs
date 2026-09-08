#!/usr/bin/env node
// Checks that USER_MANUAL.md exists and documents every registered tool and
// slash command reachable from the generated agent's entry point.
//
// Usage: node scripts/check-manual.mjs
//   - starts at extensions/agent.ts
//   - follows local relative imports
//   - scans reachable TS files for registerTool/registerCommand
//   - verifies each name appears in USER_MANUAL.md

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MANUAL_PATH = join(ROOT, "USER_MANUAL.md");
const EXT_DIR = join(ROOT, "extensions");
const ENTRY = join(EXT_DIR, "agent.ts");

function resolveLocal(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec);
  if (existsSync(base) && statSync(base).isFile()) return base;
  if (existsSync(`${base}.ts`)) return `${base}.ts`;
  if (existsSync(`${base}.tsx`)) return `${base}.tsx`;
  if (existsSync(join(base, "index.ts"))) return join(base, "index.ts");
  return null;
}

function collectReachableFiles(entry) {
  const visited = new Set();
  const queue = [entry];

  while (queue.length > 0) {
    const file = queue.shift();
    if (visited.has(file)) continue;
    if (!existsSync(file) || !statSync(file).isFile()) continue;
    visited.add(file);

    const src = readFileSync(file, "utf8");
    const importRe = /from\s+["'](\.[^"']+)["']/g;
    let m;
    while ((m = importRe.exec(src)) !== null) {
      const resolved = resolveLocal(file, m[1]);
      if (resolved && !visited.has(resolved)) queue.push(resolved);
    }
  }

  return [...visited];
}

function extractNames(file) {
  const src = readFileSync(file, "utf8");
  const toolNames = [];
  const commandNames = [];

  const toolRe = /registerTool\(\s*\{[\s\S]*?\bname:\s*["']([^"']+)["']/g;
  let m;
  while ((m = toolRe.exec(src)) !== null) {
    if (!toolNames.includes(m[1])) toolNames.push(m[1]);
  }

  const commandRe = /registerCommand\(\s*["']([^"']+)["']/g;
  while ((m = commandRe.exec(src)) !== null) {
    if (!commandNames.includes(m[1])) commandNames.push(m[1]);
  }

  return { toolNames, commandNames };
}

function main() {
  if (!existsSync(MANUAL_PATH)) {
    console.error("FAIL USER_MANUAL.md not found");
    process.exit(1);
  }

  if (!existsSync(ENTRY)) {
    console.error("FAIL extensions/agent.ts not found");
    process.exit(1);
  }

  const manual = readFileSync(MANUAL_PATH, "utf8");
  const files = collectReachableFiles(ENTRY);
  const allTools = [];
  const allCommands = [];

  for (const file of files) {
    const { toolNames, commandNames } = extractNames(file);
    allTools.push(...toolNames);
    allCommands.push(...commandNames);
  }

  const uniqueTools = [...new Set(allTools)];
  const uniqueCommands = [...new Set(allCommands)];
  const missing = [];

  for (const name of uniqueTools) {
    if (!manual.includes(name)) missing.push(`tool: ${name}`);
  }
  for (const name of uniqueCommands) {
    if (!manual.includes(name)) missing.push(`command: /${name}`);
  }

  if (missing.length > 0) {
    console.error("FAIL USER_MANUAL.md is missing documentation for:");
    for (const item of missing) console.error(`  - ${item}`);
    console.error(`\nTools found: ${uniqueTools.length}`);
    console.error(`Commands found: ${uniqueCommands.length}`);
    process.exit(1);
  }

  console.log(`PASS USER_MANUAL.md documents ${uniqueTools.length} tool(s) and ${uniqueCommands.length} command(s).`);
}

main();
