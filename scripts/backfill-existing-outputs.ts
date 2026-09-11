import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUTS = join(ROOT, "benchmark", "outputs");
const CHECK_SCRIPT = join(
  ROOT,
  "templates",
  "project",
  "scripts",
  "check-manual.mjs",
);

function collectNames(dir: string): { tools: string[]; commands: string[] } {
  const tools = new Set<string>();
  const commands = new Set<string>();
  const extensionsDir = join(dir, "extensions");
  if (!existsSync(extensionsDir)) return { tools: [], commands: [] };

  for (const entry of readdirSync(extensionsDir)) {
    if (!entry.endsWith(".ts")) continue;
    const source = readFileSync(join(extensionsDir, entry), "utf-8");
    for (const match of source.matchAll(
      /registerTool\(\s*\{[\s\S]*?\bname:\s*["']([^"']+)["']/g,
    )) {
      tools.add(match[1]);
    }
    for (const match of source.matchAll(
      /registerCommand\(\s*["']([^"']+)["']/g,
    )) {
      commands.add(match[1]);
    }
  }

  return { tools: [...tools], commands: [...commands] };
}

function writeManual(dir: string): void {
  const { tools, commands } = collectNames(dir);
  const lines = [
    `# ${dir.split(/[\\/]/).pop()} 使用手册`,
    "",
    "## 工具",
    "",
    ...(tools.length ? tools.map((name) => `- \`${name}\``) : ["- (无)"]),
    "",
    "## 命令",
    "",
    ...(commands.length
      ? commands.map((name) => `- \`/${name}\``)
      : ["- (无)"]),
    "",
  ];
  writeFileSync(join(dir, "USER_MANUAL.md"), lines.join("\n"), "utf-8");
}

if (!existsSync(OUTPUTS)) {
  process.exit(0);
}

for (const entry of readdirSync(OUTPUTS, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const dir = join(OUTPUTS, entry.name);
  if (!existsSync(join(dir, "extensions", "agent.ts"))) continue;

  const packagePath = join(dir, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf-8"));
  pkg.scripts = {
    ...(pkg.scripts ?? {}),
    "check:manual": "node scripts/check-manual.mjs",
  };
  pkg.peerDependencies = {
    "@earendil-works/pi-coding-agent": "*",
    typebox: "*",
    ...(pkg.peerDependencies ?? {}),
  };
  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`, "utf-8");

  mkdirSync(join(dir, "scripts"), { recursive: true });
  copyFileSync(CHECK_SCRIPT, join(dir, "scripts", "check-manual.mjs"));
  writeManual(dir);
  console.log(`Backfilled ${entry.name}`);
}
