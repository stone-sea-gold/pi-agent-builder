# Phase 5 — Benchmark and E2E Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `npm run benchmark` 改成任务驱动并纳入 `check:manual`，新增 `npm run test:e2e` 统一运行四个能力的真实端到端测试。

**Architecture:** benchmark 先根据 tasks 构造/校验 outputs，再逐产物跑 tsc、eval、check:manual；E2E 统一入口用 `tsx --test` 顺序运行 `benchmark/e2e/*.test.ts`，真实依赖 DeepSeek、`pi` CLI 和本地 MCP server。

**Tech Stack:** TypeScript、Node `node:test`、`tsx`、DeepSeek `deepseek-v4-flash`、Pi 0.84.1、MCP SDK。

---

### Task 1: 统一 E2E 入口

**Files:**
- Create: `benchmark/e2e/run-e2e.ts`
- Modify: `package.json`

- [ ] **Step 1: 创建 `benchmark/e2e/run-e2e.ts`**

完整内容：

```ts
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const tests = readdirSync(here)
  .filter((entry) => entry.endsWith(".test.ts"))
  .sort()
  .map((entry) => join(here, entry));

if (tests.length === 0) {
  console.error("No E2E tests found.");
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  ["--import", "tsx", "--test", ...tests],
  { stdio: "inherit" },
);

process.exit(result.status ?? 1);
```

- [ ] **Step 2: 增加 `test:e2e` 脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"test:e2e": "tsx benchmark/e2e/run-e2e.ts"
```

- [ ] **Step 3: 验证入口能找到测试**

Run:

```bash
npm run test:e2e
```

Expected: 运行 Phase 1-4 已创建的 E2E 测试；如果真实依赖不可用，测试给出明确失败原因。

- [ ] **Step 4: Commit**

```bash
git add benchmark/e2e/run-e2e.ts package.json
git commit -m "test(e2e): add unified e2e runner"
```

---

### Task 2: 任务驱动 benchmark

**Files:**
- Modify: `benchmark/run-benchmark.ts`
- Modify: `package.json`

- [ ] **Step 1: 重写 `benchmark/run-benchmark.ts`**

完整内容：

```ts
import { execSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const TASKS = join(HERE, "tasks");
const OUTPUTS = join(HERE, "outputs");
const RESULTS = join(HERE, "results.json");

interface TaskResult {
  task: string;
  outputPresent: boolean;
  compile: "pass" | "fail" | "missing";
  evalPassed: number | null;
  evalTotal: number | null;
  manual: "pass" | "fail" | "missing";
}

function run(command: string, cwd: string): { ok: boolean; stdout: string } {
  try {
    const stdout = execSync(command, {
      cwd,
      stdio: "pipe",
      encoding: "utf-8",
    });
    return { ok: true, stdout };
  } catch (error: any) {
    return {
      ok: false,
      stdout: String(error?.stdout ?? "") + String(error?.stderr ?? ""),
    };
  }
}

const taskNames = readdirSync(TASKS)
  .filter((entry) => entry.endsWith(".md"))
  .map((entry) => entry.replace(/\.md$/, ""))
  .sort();

if (taskNames.length === 0) {
  console.error("No benchmark tasks found.");
  process.exit(1);
}

const results: TaskResult[] = [];

for (const task of taskNames) {
  const dir = join(OUTPUTS, task);
  if (!existsSync(dir)) {
    results.push({
      task,
      outputPresent: false,
      compile: "missing",
      evalPassed: null,
      evalTotal: null,
      manual: "missing",
    });
    continue;
  }

  const compile = run("npx tsc --noEmit", dir);
  const evalRun = run("npx tsx eval/run-eval.ts", dir);
  const manualRun = run("npm run check:manual", dir);

  const match = evalRun.stdout.match(/(\d+)\/(\d+) passed/);
  results.push({
    task,
    outputPresent: true,
    compile: compile.ok ? "pass" : "fail",
    evalPassed: match ? Number(match[1]) : null,
    evalTotal: match ? Number(match[2]) : null,
    manual: manualRun.ok ? "pass" : "fail",
  });
}

const total = results.length;
const outputsPresent = results.filter((result) => result.outputPresent).length;
const compilePassed = results.filter((result) => result.compile === "pass").length;
const manualPassed = results.filter((result) => result.manual === "pass").length;
const evalResults = results.filter(
  (result) => result.evalPassed !== null && result.evalTotal !== null,
);
const evalRate = evalResults.length
  ? evalResults.reduce(
      (sum, result) => sum + result.evalPassed! / result.evalTotal!,
      0,
    ) / evalResults.length
  : 0;

const piVersion = (() => {
  try {
    return execSync("pi --version", { encoding: "utf-8" }).trim();
  } catch {
    return "unknown";
  }
})();

const summary = {
  generatedAt: new Date().toISOString(),
  piVersion,
  taskCount: total,
  outputsPresent,
  compilePassRate: total ? compilePassed / total : 0,
  manualPassRate: total ? manualPassed / total : 0,
  evalRate,
  results,
};

writeFileSync(RESULTS, JSON.stringify(summary, null, 2));
console.table(results);
console.log(`\nTask coverage: ${outputsPresent}/${total}`);
console.log(`Compile pass rate: ${(summary.compilePassRate * 100).toFixed(0)}%`);
console.log(`Manual pass rate: ${(summary.manualPassRate * 100).toFixed(0)}%`);
console.log(`Eval pass rate: ${(summary.evalRate * 100).toFixed(0)}%`);
process.exit(
  outputsPresent === total &&
    compilePassed === total &&
    manualPassed === total &&
    evalRate === 1
    ? 0
    : 1,
);
```

- [ ] **Step 2: 运行 benchmark**

Run:

```bash
npm run benchmark
```

Expected: 当前会因缺少四个新能力产物而失败。这是预期的，Phase 5 Task 3 会补齐产物。

- [ ] **Step 3: Commit**

```bash
git add benchmark/run-benchmark.ts
git commit -m "test(benchmark): make runner task-driven"
```

---

### Task 3: 生成四个能力 benchmark 产物

**Files:**
- Create: `scripts/lib/build-agent-project.ts`
- Create: `scripts/generate-benchmark-outputs.ts`
- Modify: `package.json`

- [ ] **Step 1: 创建 `scripts/lib/build-agent-project.ts`**

完整内容：

```ts
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type Capability = "mcp" | "skills" | "subagent" | "plan-mode";

export interface BuildProjectOptions {
  outputDir: string;
  name: string;
  description: string;
  capabilities: Capability[];
  evalCases: Array<Record<string, unknown>>;
}

const REPO_ROOT = join(dirname(new URL(import.meta.url).pathname), "..", "..");

function copyBase(outputDir: string): void {
  const base = join(REPO_ROOT, "templates", "project");
  cpSync(base, outputDir, { recursive: true });
}

const CAPABILITY_FILES: Record<Capability, string[]> = {
  mcp: ["extensions/mcp.ts", "extensions/mcp-core.ts", "mcp.example.json"],
  skills: ["skills/README.md", "skills/_example/SKILL.md"],
  subagent: [
    "extensions/subagent.ts",
    "extensions/subagent-core.ts",
    "agents/README.md",
    "agents/_example.md",
  ],
  "plan-mode": [
    "extensions/plan-mode.ts",
    "extensions/plan-mode-core.ts",
  ],
};

function copyCapability(outputDir: string, capability: Capability): void {
  const sourceRoot = join(REPO_ROOT, "templates", "generated", capability);
  if (!existsSync(sourceRoot)) {
    throw new Error(`Missing generated template: ${sourceRoot}`);
  }
  for (const relativePath of CAPABILITY_FILES[capability]) {
    const source = join(sourceRoot, relativePath);
    const target = join(outputDir, relativePath);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
}

function mergePackageJson(outputDir: string, options: BuildProjectOptions): void {
  const packagePath = join(outputDir, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf-8"));

  pkg.name = options.name;
  pkg.description = options.description;
  pkg.pi = { extensions: ["./extensions/agent.ts"] };

  if (options.capabilities.includes("skills")) {
    pkg.pi.skills = ["./skills"];
  }

  if (options.capabilities.includes("mcp")) {
    const fragmentPath = join(
      REPO_ROOT,
      "templates",
      "generated",
      "mcp",
      "package.fragment.json",
    );
    const fragment = JSON.parse(readFileSync(fragmentPath, "utf-8"));
    pkg.dependencies = { ...(pkg.dependencies ?? {}), ...(fragment.dependencies ?? {}) };
  }

  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`, "utf-8");
}

function buildAgentTs(outputDir: string, options: BuildProjectOptions): void {
  const lines: string[] = [
    'import { Type } from "typebox";',
    'import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";',
    'import { tools } from "./tools";',
  ];

  if (options.capabilities.includes("mcp")) {
    lines.push('import { registerMCP } from "./mcp";');
  }
  if (options.capabilities.includes("subagent")) {
    lines.push('import { registerSubAgent } from "./subagent";');
  }
  if (options.capabilities.includes("plan-mode")) {
    lines.push('import { registerPlanMode } from "./plan-mode";');
  }

  lines.push("", "export default async function (pi: ExtensionAPI) {");
  lines.push("  pi.registerTool({");
  lines.push('    name: "echo",');
  lines.push('    label: "Echo",');
  lines.push('    description: "Echo a message.",');
  lines.push("    parameters: Type.Object({ message: Type.String() }),");
  lines.push("    async execute(_id, params) {");
  lines.push("      return { content: [{ type: \"text\", text: String(tools.echo(params)) }], details: undefined };");
  lines.push("    },");
  lines.push("  });");
  lines.push("");
  lines.push('  pi.registerCommand("help", {');
  lines.push('    description: "Show help",');
  lines.push("    handler: async (_args, ctx) => {");
  lines.push('      if (ctx.hasUI) ctx.ui.notify("Please read USER_MANUAL.md", "info");');
  lines.push("    },");
  lines.push("  });");

  if (options.capabilities.includes("mcp")) lines.push("", "  await registerMCP(pi);");
  if (options.capabilities.includes("subagent")) {
    lines.push("", "  registerSubAgent(pi);");
  }
  if (options.capabilities.includes("plan-mode")) {
    lines.push("", "  registerPlanMode(pi);");
  }

  lines.push("}", "");
  writeFileSync(join(outputDir, "extensions", "agent.ts"), lines.join("\n"), "utf-8");
}

function writeEval(outputDir: string, options: BuildProjectOptions): void {
  writeFileSync(
    join(outputDir, "eval", "cases.json"),
    `${JSON.stringify(options.evalCases, null, 2)}\n`,
    "utf-8",
  );
}

function writeManual(outputDir: string, options: BuildProjectOptions): void {
  const capabilities = options.capabilities.length
    ? options.capabilities.map((capability) => `- ${capability}`).join("\n")
    : "- (none)";
  const manual = [
    `# ${options.name} 使用手册`,
    "",
    options.description,
    "",
    "## 工具",
    "",
    "- `echo`",
    ...(options.capabilities.includes("mcp") ? ["- MCP 工具（由 `mcp.json` 动态注册）"] : []),
    ...(options.capabilities.includes("subagent") ? ["- `run_subagent`"] : []),
    "",
    "## 命令",
    "",
    "- `/help`",
    ...(options.capabilities.includes("plan-mode") ? ["- `/plan`", "- `/todos`"] : []),
    ...(options.capabilities.includes("skills") ? ["- `/skill:<name>`（Pi 原生 skill 命令）"] : []),
    "",
    "## 能力",
    "",
    capabilities,
    "",
  ].join("\n");
  writeFileSync(join(outputDir, "USER_MANUAL.md"), manual, "utf-8");
}

export function buildAgentProject(options: BuildProjectOptions): void {
  rmSync(options.outputDir, { recursive: true, force: true });
  mkdirSync(options.outputDir, { recursive: true });
  copyBase(options.outputDir);

  for (const capability of options.capabilities) {
    copyCapability(options.outputDir, capability);
  }

  mergePackageJson(options.outputDir, options);
  buildAgentTs(options.outputDir, options);
  writeEval(options.outputDir, options);
  writeManual(options.outputDir, options);
}
```

- [ ] **Step 2: 创建 `scripts/generate-benchmark-outputs.ts`**

完整内容：

```ts
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { buildAgentProject, type Capability } from "./lib/build-agent-project.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUTS = join(ROOT, "benchmark", "outputs");
const echoCase = {
  tool: "echo",
  input: { message: "hello" },
  expected: "hello",
};

const projects: Array<{
  name: string;
  description: string;
  capabilities: Capability[];
}> = [
  {
    name: "mcp-agent",
    description: "Agent with MCP-lite support.",
    capabilities: ["mcp"],
  },
  {
    name: "skill-agent",
    description: "Agent with native Pi skills.",
    capabilities: ["skills"],
  },
  {
    name: "subagent-agent",
    description: "Agent with single-task subagent support.",
    capabilities: ["subagent"],
  },
  {
    name: "plan-mode-agent",
    description: "Agent with lite plan mode.",
    capabilities: ["plan-mode"],
  },
  {
    name: "combo-agent",
    description: "Agent with MCP, skills, subagent and plan mode.",
    capabilities: ["mcp", "skills", "subagent", "plan-mode"],
  },
];

for (const project of projects) {
  buildAgentProject({
    outputDir: join(OUTPUTS, project.name),
    name: project.name,
    description: project.description,
    capabilities: project.capabilities,
    evalCases: [echoCase],
  });
  console.log(`Generated ${project.name}`);
}
```

- [ ] **Step 3: 增加脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"generate:benchmark-outputs": "tsx scripts/generate-benchmark-outputs.ts"
```

- [ ] **Step 4: 生成产物**

Run:

```bash
npm run generate:benchmark-outputs
```

Expected: 依次输出 `Generated mcp-agent`、`skill-agent`、`subagent-agent`、`plan-mode-agent`、`combo-agent`。

- [ ] **Step 5: 修正产物 checks**

Run:

```bash
for dir in benchmark/outputs/mcp-agent benchmark/outputs/skill-agent benchmark/outputs/subagent-agent benchmark/outputs/plan-mode-agent benchmark/outputs/combo-agent; do
  echo "== $dir"
  (cd "$dir" && npx tsc --noEmit && npx tsx eval/run-eval.ts && npm run check:manual)
done
```

Expected: 全部通过。如果 `check:manual` 因动态 MCP 工具或 skill 命令报错，更新 `USER_MANUAL.md` 文案使其覆盖所有注册名。

- [ ] **Step 6: Commit**

```bash
git add scripts package.json benchmark/outputs
git commit -m "test(benchmark): generate capability outputs"
```

---

### Task 4: 处理未纳入范围的 benchmark tasks

**Files:**
- Move: `benchmark/tasks/input-guard-agent.md` → `benchmark/tasks-deferred/`
- Move: `benchmark/tasks/permission-gate-agent.md` → `benchmark/tasks-deferred/`
- Move: `benchmark/tasks/tool-override-agent.md` → `benchmark/tasks-deferred/`
- Move: `benchmark/tasks/isolation-sandbox-agent.md` → `benchmark/tasks-deferred/`
- Move: `benchmark/tasks/sandbox-agent.md` → `benchmark/tasks-deferred/`
- Delete: `benchmark/outputs/sandbox-agent/`
- Delete: `benchmark/outputs/skills-agent/`（旧命名，新产物为 `skill-agent`）
- Create: `benchmark/tasks-deferred/README.md`

- [ ] **Step 1: 创建归档目录并移动任务**

Run:

```bash
mkdir -p benchmark/tasks-deferred
git mv benchmark/tasks/input-guard-agent.md benchmark/tasks-deferred/
git mv benchmark/tasks/permission-gate-agent.md benchmark/tasks-deferred/
git mv benchmark/tasks/tool-override-agent.md benchmark/tasks-deferred/
git mv benchmark/tasks/isolation-sandbox-agent.md benchmark/tasks-deferred/
git mv benchmark/tasks/sandbox-agent.md benchmark/tasks-deferred/
rm -rf benchmark/outputs/sandbox-agent benchmark/outputs/skills-agent
```

- [ ] **Step 2: 创建说明**

`benchmark/tasks-deferred/README.md`：

```markdown
# Deferred benchmark tasks

这些任务不属于本次四能力范围：

- `input-guard-agent`、`permission-gate-agent`、`tool-override-agent`：L4 保留能力，暂不纳入验收；
- `isolation-sandbox-agent`、`sandbox-agent`：沙箱能力已明确删除，不再实现。

不要把这里的任务移回 `benchmark/tasks/`，除非对应能力重新纳入范围。
```

- [ ] **Step 3: Commit**

```bash
git add benchmark/tasks benchmark/tasks-deferred
git commit -m "test(benchmark): defer out-of-scope tasks"
```

---

### Task 5: 回填既有产物的 USER_MANUAL 与 check:manual

**Files:**
- Create: `scripts/backfill-existing-outputs.ts`
- Modify: `package.json`
- Modify: `benchmark/outputs/**/package.json`
- Create: `benchmark/outputs/**/USER_MANUAL.md`
- Create: `benchmark/outputs/**/scripts/check-manual.mjs`

- [ ] **Step 1: 创建 `scripts/backfill-existing-outputs.ts`**

完整内容：

```ts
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
```

- [ ] **Step 2: 增加脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"backfill:outputs": "tsx scripts/backfill-existing-outputs.ts"
```

- [ ] **Step 3: 运行回填**

Run:

```bash
npm run backfill:outputs
```

Expected: 每个 output 目录打印 `Backfilled <name>`。

- [ ] **Step 4: 验证每个产物的 manuals**

Run:

```bash
for dir in benchmark/outputs/*/; do
  if [ -f "$dir/package.json" ]; then
    echo "== $dir"
    (cd "$dir" && npm run check:manual)
  fi
done
```

Expected: 全部 `PASS`。

- [ ] **Step 5: Commit**

```bash
git add scripts package.json benchmark/outputs
git commit -m "test(benchmark): backfill manuals and manual checks"
```

---

### Task 6: Generator 与 templates/generated 快照同步

**Files:**
- Create: `runtime/src/generators/template-loader.ts`
- Modify: `runtime/src/generators/mcp.ts`
- Modify: `runtime/src/generators/skills.ts`
- Modify: `runtime/src/generators/subagent.ts`
- Modify: `runtime/src/generators/plan-mode.ts`
- Create: `runtime/tests/templates.test.ts`
- Modify: `package.json`

- [ ] **Step 1: 创建 `runtime/src/generators/template-loader.ts`**

完整内容：

```ts
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GeneratedFile } from "../generator/types.js";

const TEMPLATES_ROOT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "templates",
  "generated",
);

export function loadTemplateFiles(
  capability: string,
  paths: string[],
): GeneratedFile[] {
  return paths.map((path) => ({
    path,
    content: readFileSync(
      join(TEMPLATES_ROOT, capability, path),
      "utf-8",
    ),
  }));
}
```

- [ ] **Step 2: 用 template-loader 重写四个 generator**

`runtime/src/generators/mcp.ts`：

```ts
import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = [
  "extensions/mcp.ts",
  "extensions/mcp-core.ts",
  "mcp.example.json",
];

export const mcpGenerator: CapabilityGenerator = {
  id: "capability.mcp",
  name: "MCP Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("mcp", FILES);
  },
};
```

`runtime/src/generators/skills.ts`：

```ts
import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = ["skills/README.md", "skills/_example/SKILL.md"];

export const skillsGenerator: CapabilityGenerator = {
  id: "capability.skills",
  name: "Skills Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("skills", FILES);
  },
};
```

`runtime/src/generators/subagent.ts`：

```ts
import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = [
  "extensions/subagent.ts",
  "extensions/subagent-core.ts",
  "agents/README.md",
  "agents/_example.md",
];

export const subagentGenerator: CapabilityGenerator = {
  id: "capability.subagent",
  name: "Subagent Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("subagent", FILES);
  },
};
```

`runtime/src/generators/plan-mode.ts`：

```ts
import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = [
  "extensions/plan-mode.ts",
  "extensions/plan-mode-core.ts",
];

export const planModeGenerator: CapabilityGenerator = {
  id: "capability.plan-mode",
  name: "Plan Mode Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("plan-mode", FILES);
  },
};
```

- [ ] **Step 3: 创建 `runtime/tests/templates.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mcpGenerator,
  planModeGenerator,
  skillsGenerator,
  subagentGenerator,
} from "../src/generators/index.js";
import { loadTemplateFiles } from "../src/generators/template-loader.js";
import type { CapabilityGenerator } from "../src/generator/types.js";

const cases: Array<{
  capability: string;
  generator: CapabilityGenerator;
  files: string[];
}> = [
  {
    capability: "mcp",
    generator: mcpGenerator,
    files: ["extensions/mcp.ts", "extensions/mcp-core.ts", "mcp.example.json"],
  },
  {
    capability: "skills",
    generator: skillsGenerator,
    files: ["skills/README.md", "skills/_example/SKILL.md"],
  },
  {
    capability: "subagent",
    generator: subagentGenerator,
    files: [
      "extensions/subagent.ts",
      "extensions/subagent-core.ts",
      "agents/README.md",
      "agents/_example.md",
    ],
  },
  {
    capability: "plan-mode",
    generator: planModeGenerator,
    files: ["extensions/plan-mode.ts", "extensions/plan-mode-core.ts"],
  },
];

test("generator outputs match templates/generated", async () => {
  for (const item of cases) {
    const actual = await item.generator.generate({} as any, {});
    const expected = loadTemplateFiles(item.capability, item.files);
    assert.deepEqual(actual, expected, item.capability);
  }
});
```

- [ ] **Step 4: 增加脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"verify:templates": "tsx --test runtime/tests/templates.test.ts"
```

- [ ] **Step 5: 运行验证**

Run:

```bash
npm run verify:templates
npm run check
```

Expected: 全部通过。

- [ ] **Step 6: Commit**

```bash
git add runtime package.json
git commit -m "refactor(runtime): load capability generators from templates"
```

---

### Task 7: benchmark 全绿验证

- [ ] **Step 1: 运行 benchmark**

Run:

```bash
npm run benchmark
```

Expected: runner 只遍历 `benchmark/tasks/` 中剩余的任务。

本次范围内任务：

```text
calculator-agent
combo-agent
mcp-agent
plan-mode-agent
skill-agent
subagent-agent
todo-agent
unit-converter-agent
weather-agent
word-count-agent
```

不在此列表的任务已移动到 `benchmark/tasks-deferred/`，不再影响 benchmark 分母。

- [ ] **Step 2: 再次运行 benchmark**

Run:

```bash
npm run benchmark
```

Expected: 本次实现范围内所有任务均为 `pass`；如有未纳入范围的 task，结果中明确显示失败。

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "test(benchmark): verify task-driven results"
```

---

## Phase 5 完成标准

- [ ] `npm run test:e2e` 统一入口存在
- [ ] benchmark 遍历 `benchmark/tasks/`，缺少产物即失败
- [ ] benchmark 对每个产物跑 `tsc`、`eval`、`check:manual`
- [ ] `results.json` 包含 commit、Pi 版本、时间、任务覆盖率
- [ ] 四个能力都有 benchmark 产物
- [ ] `npm run benchmark` 在本次范围内全绿
