# Phase 0 — Runtime Cleanup, Base Template, TypeBox Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 删除 runtime 旧插件形态与沙箱代码，建立 Subagent 内部基础设施，重组 `templates/project/`，把全仓库从 `@sinclair/typebox` 迁移到 Pi 自带 `typebox`，并保持类型检查与 runtime 测试全绿。

**Architecture:** runtime 收敛为宿主侧 generator 库 + Subagent 内部基础设施；`templates/project/` 成为生成物基础骨架；L4 可选模块保留在 `templates/extensions/`；所有 TypeScript 代码统一使用 `typebox`。

**Tech Stack:** TypeScript、Node.js、`tsx`、Node `node:test`、`@earendil-works/pi-coding-agent@0.84.1`、`typebox@1.3.7`。

---

### Task 1: 增加 typebox 依赖

**Files:**
- Modify: `package.json`
- Modify: `runtime/package.json`

- [ ] **Step 1: 修改根 `package.json`**

把 `devDependencies` 中的 `@sinclair/typebox` 替换为：

```json
"typebox": "1.3.7",
```

- [ ] **Step 2: 修改 `runtime/package.json`**

把 `dependencies` 中的 `@sinclair/typebox` 替换为：

```json
"typebox": "1.3.7",
```

- [ ] **Step 3: 安装依赖**

Run:

```bash
npm install --cache /tmp/npm-cache
```

Expected: exit 0，`package-lock.json` 更新。

如果遇到 `EACCES`，改用：

```bash
npm install --cache /tmp/npm-cache --no-audit --no-fund
```

- [ ] **Step 4: 验证版本**

Run:

```bash
node -p "require('./node_modules/typebox/package.json').version"
```

Expected: `1.3.7`

- [ ] **Step 5: Commit**

```bash
git add package.json runtime/package.json package-lock.json
git commit -m "chore: switch to pi-bundled typebox"
```

---

### Task 2: 全仓库迁移到 typebox

**Files:**
- Modify: 所有仍 import `@sinclair/typebox` 的 `.ts` 文件
- Modify: 所有仍引用 `@sinclair/typebox` 的 `.md` 文档

- [ ] **Step 1: 找出所有引用**

Run:

```bash
grep -rl --include="*.ts" "@sinclair/typebox" . | grep -v node_modules | sort
```

Expected: 列出 `references/`、`templates/`、`runtime/`、`benchmark/` 下的相关文件。

- [ ] **Step 2: 批量替换**

Run:

```bash
grep -rl --include="*.ts" "@sinclair/typebox" . \
  | grep -v node_modules \
  | while IFS= read -r file; do
      sed -i 's|@sinclair/typebox|typebox|g' "$file"
    done
```

- [ ] **Step 2b: 批量替换 Markdown 文档**

Run:

```bash
grep -rl "@sinclair/typebox" references templates docs SKILL.md PROTOCOL.md AGENTS.md README.md 2>/dev/null \
  | while IFS= read -r file; do
      sed -i 's|@sinclair/typebox|typebox|g' "$file"
    done
```

- [ ] **Step 3: 验证无残留**

Run:

```bash
grep -rn "@sinclair/typebox" . | grep -v node_modules || true
```

Expected: 无输出。

- [ ] **Step 4: 运行类型检查**

Run:

```bash
npm run check
```

Expected: exit 0。

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "refactor: migrate to pi-bundled typebox"
```

---

### Task 3: 删除旧插件形态代码与 sandbox generator

**Files:**
- Delete: `runtime/src/registry.ts`
- Delete: `runtime/src/types.ts`
- Delete: `runtime/src/capabilities/mcp.ts`
- Delete: `runtime/src/capabilities/subagent.ts`
- Delete: `runtime/src/capabilities/skills.ts`
- Delete: `runtime/src/capabilities/skills-core.ts`
- Delete: `runtime/src/capabilities/sandbox.ts`
- Delete: `runtime/src/generators/sandbox.ts`
- Delete: `runtime/tests/registry.test.ts`
- Delete: `runtime/tests/capabilities.test.ts`
- Delete: `runtime/tests/skills.test.ts`
- Delete: `runtime/tests/sandbox.test.ts`
- Modify: `runtime/src/index.ts`
- Modify: `runtime/src/generators/index.ts`
- Modify: `runtime/tests/generators.test.ts`

- [ ] **Step 1: 删除旧文件**

Run:

```bash
rm -f runtime/src/registry.ts \
      runtime/src/types.ts \
      runtime/src/capabilities/mcp.ts \
      runtime/src/capabilities/subagent.ts \
      runtime/src/capabilities/skills.ts \
      runtime/src/capabilities/skills-core.ts \
      runtime/src/capabilities/sandbox.ts \
      runtime/src/generators/sandbox.ts \
      runtime/tests/registry.test.ts \
      runtime/tests/capabilities.test.ts \
      runtime/tests/skills.test.ts \
      runtime/tests/sandbox.test.ts
rmdir runtime/src/capabilities 2>/dev/null || true
```

- [ ] **Step 2: 更新 `runtime/src/generators/index.ts`**

完整替换为：

```ts
export { subagentGenerator } from "./subagent.js";
export { mcpGenerator } from "./mcp.js";
export { skillsGenerator } from "./skills.js";
export { planModeGenerator } from "./plan-mode.js";
```

- [ ] **Step 3: 更新 `runtime/src/index.ts`**

完整替换为：

```ts
export { GeneratorRegistry } from "./generator/registry.js";
export type { CapabilityGenerator, GenerateContext, GeneratedFile } from "./generator/types.js";
export { writeGeneratedFiles, applyPartialUpdate } from "./generator/writer.js";
export { subagentGenerator, mcpGenerator, skillsGenerator, planModeGenerator } from "./generators/index.js";
export { IsolationManager } from "./isolation/manager.js";
export { createLocalProcessBackend } from "./isolation/backends/local-process.js";
export { InstancePool } from "./concurrency/pool.js";
```

- [ ] **Step 4: 更新 `runtime/tests/generators.test.ts`**

完整替换为：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { subagentGenerator } from "../src/generators/subagent.js";
import { mcpGenerator } from "../src/generators/mcp.js";
import { skillsGenerator } from "../src/generators/skills.js";
import { planModeGenerator } from "../src/generators/plan-mode.js";
import type { GenerateContext } from "../src/generator/types.js";

const ctx = {} as GenerateContext;

const allGenerators = [
  subagentGenerator,
  mcpGenerator,
  skillsGenerator,
  planModeGenerator,
];

test("all generators return files without runtime imports", async () => {
  for (const gen of allGenerators) {
    const files = await gen.generate(ctx, { testMode: true });
    assert.ok(files.length > 0, `${gen.id} should produce files`);
    for (const file of files) {
      assert.ok(
        !file.content.includes('from "@pi-agent-builder/runtime"'),
        `${gen.id} output must not import runtime`,
      );
      assert.ok(
        !file.content.includes('require("@pi-agent-builder/runtime")'),
        `${gen.id} output must not require runtime`,
      );
    }
  }
});

test("subagent generator emits run_subagent", async () => {
  const files = await subagentGenerator.generate(ctx, { testMode: true });
  assert.ok(files.some((f) => f.content.includes("run_subagent")));
});

test("mcp generator emits mcp_echo", async () => {
  const files = await mcpGenerator.generate(ctx, { testMode: true });
  assert.ok(files.some((f) => f.content.includes("mcp_echo")));
});

test("skills generator emits skills-core and skills adapter", async () => {
  const files = await skillsGenerator.generate(ctx, {});
  assert.ok(files.some((f) => f.path === "extensions/skills-core.ts"));
  assert.ok(files.some((f) => f.path === "extensions/skills.ts"));
});

test("plan-mode generator emits /plan and /todos", async () => {
  const files = await planModeGenerator.generate(ctx, {});
  const content = files.map((f) => f.content).join("\n");
  assert.ok(content.includes("registerCommand"));
  assert.ok(content.includes("todos"));
});
```

- [ ] **Step 5: 运行类型检查与 runtime 测试**

Run:

```bash
npm run check
cd runtime && npm test
```

Expected: `npm run check` exit 0；runtime 测试全绿。

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor(runtime): remove legacy plugins and sandbox generator"
```

---

### Task 4: 建立 Subagent 内部基础设施

**Files:**
- Create: `runtime/src/subagent/runner.ts`
- Move: `runtime/src/isolation/types.ts` → `runtime/src/subagent/types.ts`
- Move: `runtime/src/concurrency/pool.ts` → `runtime/src/subagent/pool.ts`
- Move: `runtime/src/isolation/manager.ts` → `runtime/src/subagent/manager.ts`
- Move: `runtime/src/isolation/backends/local-process.ts` → `runtime/src/subagent/local-process.ts`
- Delete: `runtime/src/isolation/`
- Delete: `runtime/src/concurrency/`
- Modify: `runtime/src/index.ts`
- Delete: `runtime/tests/isolation-manager.test.ts`
- Delete: `runtime/tests/local-process.test.ts`
- Delete: `runtime/tests/pool.test.ts`
- Create: `runtime/tests/subagent-runner.test.ts`

- [ ] **Step 1: 移动文件**

Run:

```bash
mkdir -p runtime/src/subagent
git mv runtime/src/isolation/types.ts runtime/src/subagent/types.ts
git mv runtime/src/concurrency/pool.ts runtime/src/subagent/pool.ts
git mv runtime/src/isolation/manager.ts runtime/src/subagent/manager.ts
git mv runtime/src/isolation/backends/local-process.ts runtime/src/subagent/local-process.ts
rmdir runtime/src/isolation/backends runtime/src/isolation runtime/src/concurrency 2>/dev/null || true
```

- [ ] **Step 2: 修正移动后的 import**

Run:

```bash
sed -i 's#"../types.js"#"./types.js"#g' runtime/src/subagent/local-process.ts
sed -i 's#"../types.js"#"./types.js"#g' runtime/src/subagent/manager.ts
```

- [ ] **Step 3: 创建 `runtime/src/subagent/runner.ts`**

完整内容：

```ts
import { IsolationManager } from "./manager.js";
import { InstancePool } from "./pool.js";
import { createLocalProcessBackend } from "./local-process.js";
import type { AgentInstance, AgentInstanceConfig } from "./types.js";

export interface SubagentRunResult {
  id: string;
  pid?: number;
  exitCode: number;
  stdout: string;
  stderr: string;
  truncated: boolean;
}

export interface SubagentRunnerOptions {
  maxParallel?: number;
  timeoutMs?: number;
  maxOutputBytes?: number;
}

function waitForExit(instance: AgentInstance, signal: AbortSignal): Promise<number> {
  if (!instance.process?.pid) return Promise.resolve(1);
  return new Promise<number>((resolve) => {
    const finish = (code: number) => {
      instance.process?.removeListener("exit", onExit);
      signal.removeEventListener("abort", onAbort);
      resolve(code);
    };
    const onExit = (code: number | null) => finish(code ?? 0);
    const onAbort = () => finish(124);
    instance.process.once("exit", onExit);
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });
}

function truncate(text: string, maxBytes: number): { text: string; truncated: boolean } {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return { text, truncated: false };
  const sliced = text.slice(0, maxBytes);
  return {
    text: `${sliced}\n\n[Output truncated at ${maxBytes} bytes]`,
    truncated: true,
  };
}

export class SubagentRunner {
  private readonly manager = new IsolationManager();
  private readonly pool: InstancePool;
  private readonly maxOutputBytes: number;

  constructor(options: SubagentRunnerOptions = {}) {
    this.manager.registerBackend(createLocalProcessBackend());
    this.pool = new InstancePool({
      maxParallel: options.maxParallel ?? 4,
      timeoutMs: options.timeoutMs ?? 10 * 60 * 1000,
    });
    this.maxOutputBytes = options.maxOutputBytes ?? 50 * 1024;
  }

  get activeCount(): number {
    return this.pool.activeCount;
  }

  get queuedCount(): number {
    return this.pool.queuedCount;
  }

  async run(config: AgentInstanceConfig): Promise<SubagentRunResult> {
    return this.pool.run(async (signal) => {
      const instance = await this.manager.createInstance("local-process", config);
      try {
        const exitCode = await waitForExit(instance, signal);
        const merged = instance.logs.join("");
        const result = truncate(merged, this.maxOutputBytes);
        return {
          id: instance.id,
          pid: instance.pid,
          exitCode,
          stdout: result.text,
          stderr: "",
          truncated: result.truncated,
        };
      } finally {
        await this.manager.destroyInstance(instance);
      }
    });
  }

  async runAll(configs: AgentInstanceConfig[]): Promise<SubagentRunResult[]> {
    return Promise.all(configs.map((config) => this.run(config)));
  }
}
```

- [ ] **Step 4: 更新 `runtime/src/index.ts`**

完整替换为：

```ts
export { GeneratorRegistry } from "./generator/registry.js";
export type { CapabilityGenerator, GenerateContext, GeneratedFile } from "./generator/types.js";
export { writeGeneratedFiles, applyPartialUpdate } from "./generator/writer.js";
export { subagentGenerator, mcpGenerator, skillsGenerator, planModeGenerator } from "./generators/index.js";
export { SubagentRunner } from "./subagent/runner.js";
export type { SubagentRunResult, SubagentRunnerOptions } from "./subagent/runner.js";
```

- [ ] **Step 5: 删除旧测试**

Run:

```bash
rm -f runtime/tests/isolation-manager.test.ts \
      runtime/tests/local-process.test.ts \
      runtime/tests/pool.test.ts
```

- [ ] **Step 6: 创建 `runtime/tests/subagent-runner.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SubagentRunner } from "../src/subagent/runner.js";
import { InstancePool } from "../src/subagent/pool.js";

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "pi-subagent-runner-"));
}

test("subagent runner runs a child process and captures output", async () => {
  const base = tempDir();
  try {
    const runner = new SubagentRunner({ maxParallel: 2, timeoutMs: 5000 });
    const result = await runner.run({
      id: "ok",
      cwd: base,
      piHome: join(base, ".pi"),
      command: process.execPath,
      args: ["-e", "console.log('subagent-ok')"],
    });
    assert.equal(result.exitCode, 0);
    assert.ok(result.stdout.includes("subagent-ok"));
    assert.ok(result.pid);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("subagent runner kills a timed out child process", async () => {
  const base = tempDir();
  try {
    const runner = new SubagentRunner({ maxParallel: 1, timeoutMs: 100 });
    const result = await runner.run({
      id: "slow",
      cwd: base,
      piHome: join(base, ".pi"),
      command: process.execPath,
      args: ["-e", "setInterval(() => {}, 1000)"],
    });
    assert.equal(result.exitCode, 124);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("instance pool respects maxParallel", async () => {
  const pool = new InstancePool({ maxParallel: 2 });
  let active = 0;
  let maxActive = 0;

  const tasks = Array.from({ length: 5 }, () => async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, 10));
    active--;
  });

  await pool.runAll(tasks);
  assert.ok(maxActive <= 2, `max active was ${maxActive}`);
});

test("subagent runner runs multiple child processes", async () => {
  const base = tempDir();
  try {
    const runner = new SubagentRunner({ maxParallel: 2, timeoutMs: 5000 });
    const results = await runner.runAll(
      Array.from({ length: 3 }, (_, i) => ({
        id: `multi-${i}`,
        cwd: base,
        piHome: join(base, ".pi"),
        command: process.execPath,
        args: ["-e", "console.log('multi-ok')"],
      })),
    );
    assert.equal(results.length, 3);
    for (const result of results) {
      assert.equal(result.exitCode, 0);
      assert.ok(result.stdout.includes("multi-ok"));
    }
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
```

- [ ] **Step 7: 运行类型检查与测试**

Run:

```bash
npm run check
cd runtime && npm test
```

Expected: 类型检查 exit 0；runtime 测试全绿。

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "refactor(runtime): introduce subagent runner infrastructure"
```

---

### Task 5: 模板目录重组为 `templates/project/`

**Files:**
- Move: 基础模板文件到 `templates/project/`
- Delete: 旧 L5 模板
- Rename: `templates/PLUGIN_GUIDE.md` → `templates/GENERATOR_GUIDE.md`
- Modify: `package.json`

- [ ] **Step 1: 创建目标目录**

Run:

```bash
mkdir -p templates/project/extensions templates/project/eval templates/project/scripts
```

- [ ] **Step 2: 移动基础模板**

Run:

```bash
git mv templates/package.json templates/project/package.json
git mv templates/tsconfig.json templates/project/tsconfig.json
git mv templates/extensions/agent.ts templates/project/extensions/agent.ts
git mv templates/extensions/tools.ts templates/project/extensions/tools.ts
git mv templates/eval/cases.json templates/project/eval/cases.json
git mv templates/eval/run-eval.ts templates/project/eval/run-eval.ts
git mv templates/scripts/check-manual.mjs templates/project/scripts/check-manual.mjs
git mv templates/USER_MANUAL.md templates/project/USER_MANUAL.md
git mv templates/README.md templates/project/README.md
git mv templates/PLUGIN_GUIDE.md templates/GENERATOR_GUIDE.md
rmdir templates/scripts 2>/dev/null || true
```

- [ ] **Step 3: 删除旧 L5 模板**

Run:

```bash
rm -f templates/extensions/mcp-core.ts \
      templates/extensions/mcp.ts \
      templates/extensions/subagent-core.ts \
      templates/extensions/subagent.ts \
      templates/extensions/plan-mode-core.ts \
      templates/extensions/plan-mode.ts \
      templates/extensions/sandbox-core.ts \
      templates/extensions/sandbox.ts
```

- [ ] **Step 4: 更新根 `package.json` 的 `check:manual`**

把：

```json
"check:manual": "node templates/scripts/check-manual.mjs",
```

改为：

```json
"check:manual": "node templates/project/scripts/check-manual.mjs",
```

- [ ] **Step 5: 验证模板测试**

Run:

```bash
npm run check:manual
npm run test:modules
```

Expected:

- `check:manual` 输出 `PASS USER_MANUAL.md documents 1 tool(s) and 2 command(s).`
- `test:modules` 输出 `12/12 passed`

- [ ] **Step 6: 运行类型检查**

Run:

```bash
npm run check
```

Expected: exit 0。

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "refactor(templates): split project skeleton from optional modules"
```

---

### Task 6: 创建 `templates/generated/` 骨架

**Files:**
- Create: `templates/generated/mcp/README.md`
- Create: `templates/generated/skills/README.md`
- Create: `templates/generated/subagent/README.md`
- Create: `templates/generated/plan-mode/README.md`

- [ ] **Step 1: 创建目录与占位说明**

Run:

```bash
mkdir -p templates/generated/mcp templates/generated/skills templates/generated/subagent templates/generated/plan-mode
```

`templates/generated/mcp/README.md`：

```markdown
# MCP capability template

由 Phase 4 填充：

- `extensions/mcp.ts`
- `extensions/mcp-core.ts`
- `mcp.example.json`
```

`templates/generated/skills/README.md`：

```markdown
# Skill capability template

由 Phase 1 填充：

- `skills/README.md`
- `skills/_example/SKILL.md`
```

`templates/generated/subagent/README.md`：

```markdown
# Subagent capability template

由 Phase 2 填充：

- `extensions/subagent.ts`
- `extensions/subagent-core.ts`
- `agents/README.md`
- `agents/_example.md`
```

`templates/generated/plan-mode/README.md`：

```markdown
# Plan Mode capability template

由 Phase 3 填充：

- `extensions/plan-mode.ts`
- `extensions/plan-mode-core.ts`
```

- [ ] **Step 2: Commit**

```bash
git add templates/generated
git commit -m "chore(templates): scaffold generated capability directories"
```

---

### Task 7: Phase 0 全量验证

- [ ] **Step 1: 跑完整验证**

Run:

```bash
npm run check
cd runtime && npm test
cd ..
npm run test:modules
npm run check:manual
npm run benchmark
```

Expected:

- `npm run check` exit 0
- `cd runtime && npm test` 全绿
- `npm run test:modules` 12/12 passed
- `npm run check:manual` PASS
- `npm run benchmark` compileRate 100%，evalRate 100%

- [ ] **Step 2: 确认无旧引用**

Run:

```bash
grep -rn --include="*.ts" "@sinclair/typebox" . | grep -v node_modules || true
grep -rn "sandboxGenerator\|createIsolationSandbox\|PluginRegistry" runtime templates || true
```

Expected: 无输出。

- [ ] **Step 3: Commit 修复项（如有）**

```bash
git add -A
git commit -m "chore: phase 0 verification fixes"
```

---

## Phase 0 完成标准

- [ ] `runtime/src/capabilities/` 已删除
- [ ] `runtime/src/generators/sandbox.ts` 已删除
- [ ] `runtime/src/subagent/` 已建立
- [ ] `runtime/src/index.ts` 只导出 generator 与 SubagentRunner
- [ ] `templates/project/` 已建立
- [ ] `templates/generated/` 骨架已建立
- [ ] 全仓库无 `@sinclair/typebox` 引用
- [ ] `npm run check` 通过
- [ ] `cd runtime && npm test` 通过
- [ ] `npm run test:modules` 通过
- [ ] `npm run check:manual` 通过
- [ ] `npm run benchmark` 通过
