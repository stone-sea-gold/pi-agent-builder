# Phase 2 — Subagent SA2-official-lite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 生成物自带 `./agents/*.md` 与 `run_subagent({ agent, task })`，通过官方 `pi --mode json` 事件流启动独立 `pi` 子进程完成单任务委派。

**Architecture:** 参考官方示例 `node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/`，裁剪出 single 模式；纯逻辑放在 `subagent-core.ts`，Pi 适配层放在 `subagent.ts`；子进程继承父进程认证环境，避免丢失 API key。

**Tech Stack:** TypeScript、Node.js `child_process`、`typebox`、`node:test`、`tsx`、Pi JSON 模式、DeepSeek `deepseek-v4-flash`。

---

### Task 1: 官方示例侦察

**Files:**
- Read: `node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/README.md`
- Read: `node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/index.ts`
- Read: `node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/agents.ts`
- Read: `node_modules/@earendil-works/pi-coding-agent/docs/json.md`

- [ ] **Step 1: 记录官方 single 模式的参数构造**

Run:

```bash
sed -n '269,430p' node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/index.ts
```

Expected: 能看到官方构造：

```ts
const args: string[] = ["--mode", "json", "-p", "--no-session"];
if (agent.model) args.push("--model", agent.model);
if (agent.tools && agent.tools.length > 0) args.push("--tools", agent.tools.join(","));
args.push("--append-system-prompt", tmpPromptPath);
args.push(`Task: ${task}`);
```

- [ ] **Step 2: 记录官方 JSON 解析逻辑**

Run:

```bash
sed -n '335,430p' node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/index.ts
```

Expected: 确认解析 `message_end` 和 `tool_result_end` 事件，并从 assistant message 中提取最终文本。

- [ ] **Step 3: 不提交**

侦察步骤不产生代码改动。

---

### Task 2: 创建 agents 模板

**Files:**
- Create: `templates/generated/subagent/agents/README.md`
- Create: `templates/generated/subagent/agents/_example.md`

- [ ] **Step 1: 创建 `agents/README.md`**

完整内容：

```markdown
# Subagents

本目录用于定义当前 agent 可以委派的 subagent。

## 目录结构

```text
agents/
├── README.md
└── worker.md
```

每个 `.md` 文件定义一个 subagent。

## 文件格式

```markdown
---
name: worker
description: General-purpose subagent with isolated context
tools: read, grep, find, ls, bash
model: deepseek-v4-flash
---

你是一个 worker agent，负责独立完成委派任务。

完成后输出：

## Completed
完成了什么。

## Files Changed
- `path/to/file` - 修改内容

## Notes
需要主 agent 知道的信息。
```

## 字段说明

- `name`：必填，subagent 名称，用于 `run_subagent({ agent: "worker", ... })`
- `description`：必填，一句话说明
- `tools`：可选，逗号分隔；为空时使用 Pi 默认工具
- `model`：可选，例如 `deepseek-v4-flash`；为空时使用当前 Pi 默认模型
- frontmatter 之后的正文：作为 subagent 的 system prompt

## 安全提示

`agents/*.md` 是项目内可执行提示词，可以指示模型读文件、执行 bash、修改代码。
只在自己信任的项目中使用，不要从未知仓库直接运行。
```

- [ ] **Step 2: 创建 `agents/_example.md`**

完整内容：

```markdown
---
name: worker
description: General-purpose subagent with isolated context
tools: read, grep, find, ls, bash
model: deepseek-v4-flash
---

你是一个 worker agent，在独立上下文中完成委派任务。

任务完成后输出：

## Completed
简要说明完成了什么。

## Files Changed
- `path/to/file` - 修改内容

## Notes
需要主 agent 知道的信息。
```

- [ ] **Step 3: Commit**

```bash
git add templates/generated/subagent/agents
git commit -m "feat(templates): add subagent definitions"
```

---

### Task 3: 实现 subagent-core 纯逻辑与单元测试

**Files:**
- Create: `templates/generated/subagent/extensions/subagent-core.ts`
- Create: `templates/generated/subagent/subagent-core.test.ts`

- [ ] **Step 1: 创建 `subagent-core.ts`**

完整内容：

```ts
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export interface AgentConfig {
  name: string;
  description: string;
  tools?: string[];
  model?: string;
  systemPrompt: string;
  filePath: string;
}

export interface ParsedFrontmatter {
  data: Record<string, string>;
  body: string;
}

export interface JsonEvent {
  type?: string;
  message?: {
    role?: string;
    content?: string | Array<{ type?: string; text?: string }>;
    errorMessage?: string;
    stopReason?: string;
  };
  [key: string]: unknown;
}

export function parseFrontmatter(content: string): ParsedFrontmatter {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(content);
  if (!match) return { data: {}, body: content.trim() };

  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const index = line.indexOf(":");
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (key) data[key] = value;
  }
  return { data, body: match[2].trim() };
}

export function discoverAgents(agentsDir: string): AgentConfig[] {
  if (!existsSync(agentsDir)) return [];

  const agents: AgentConfig[] = [];
  for (const entry of readdirSync(agentsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;

    const filePath = join(agentsDir, entry.name);
    const { data, body } = parseFrontmatter(readFileSync(filePath, "utf-8"));
    if (!data.name || !data.description) continue;

    const tools = data.tools
      ?.split(",")
      .map((tool) => tool.trim())
      .filter(Boolean);

    agents.push({
      name: data.name,
      description: data.description,
      tools: tools && tools.length > 0 ? tools : undefined,
      model: data.model,
      systemPrompt: body,
      filePath,
    });
  }

  return agents.sort((a, b) => a.name.localeCompare(b.name));
}

export function findAgent(agentsDir: string, name: string): AgentConfig | undefined {
  return discoverAgents(agentsDir).find((agent) => agent.name === name);
}

export function parseJsonLine(line: string): JsonEvent | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed) as JsonEvent;
  } catch {
    return undefined;
  }
}

export function extractFinalAssistantText(events: JsonEvent[]): string {
  for (let i = events.length - 1; i >= 0; i--) {
    const message = events[i].message;
    if (message?.role !== "assistant") continue;
    const content = message.content;
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
      const texts = content
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text as string);
      if (texts.length > 0) return texts.join("\n");
    }
  }
  return "";
}

export function truncateText(
  text: string,
  maxBytes: number,
): { text: string; truncated: boolean } {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return { text, truncated: false };
  const sliced = text.slice(0, maxBytes);
  return {
    text: `${sliced}\n\n[Output truncated at ${maxBytes} bytes]`,
    truncated: true,
  };
}

export function buildSubagentArgs(
  agent: AgentConfig,
  task: string,
  promptPath?: string,
): string[] {
  const args = ["--mode", "json", "-p", "--no-session"];
  if (agent.model) args.push("--model", agent.model);
  if (agent.tools && agent.tools.length > 0) {
    args.push("--tools", agent.tools.join(","));
  }
  if (promptPath) args.push("--append-system-prompt", promptPath);
  args.push(`Task: ${task}`);
  return args;
}
```

- [ ] **Step 2: 创建 `subagent-core.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildSubagentArgs,
  discoverAgents,
  extractFinalAssistantText,
  parseFrontmatter,
  parseJsonLine,
  truncateText,
} from "./extensions/subagent-core.js";

test("parseFrontmatter extracts data and body", () => {
  const parsed = parseFrontmatter(
    "---\nname: worker\ndescription: test\nmodel: deepseek-v4-flash\n---\n\nDo work.",
  );
  assert.equal(parsed.data.name, "worker");
  assert.equal(parsed.data.model, "deepseek-v4-flash");
  assert.equal(parsed.body, "Do work.");
});

test("discoverAgents reads markdown files", () => {
  const dir = mkdtempSync(join(tmpdir(), "pi-agents-"));
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "worker.md"),
      "---\nname: worker\ndescription: test\ntools: read, grep\n---\n\nBody",
      "utf-8",
    );
    writeFileSync(join(dir, "invalid.md"), "---\ndescription: no name\n---\n", "utf-8");
    const agents = discoverAgents(dir);
    assert.equal(agents.length, 1);
    assert.equal(agents[0].name, "worker");
    assert.deepEqual(agents[0].tools, ["read", "grep"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("parseJsonLine ignores invalid lines", () => {
  assert.equal(parseJsonLine("not json"), undefined);
  assert.deepEqual(parseJsonLine('{"type":"agent_start"}'), { type: "agent_start" });
});

test("extractFinalAssistantText returns last assistant text", () => {
  const text = extractFinalAssistantText([
    { message: { role: "assistant", content: [{ type: "text", text: "first" }] } },
    { message: { role: "assistant", content: [{ type: "text", text: "SUBAGENT_OK" }] } },
  ]);
  assert.equal(text, "SUBAGENT_OK");
});

test("truncateText respects max bytes", () => {
  const result = truncateText("x".repeat(100), 10);
  assert.equal(result.truncated, true);
  assert.ok(result.text.includes("[Output truncated"));
});

test("buildSubagentArgs uses official json mode", () => {
  const args = buildSubagentArgs(
    {
      name: "worker",
      description: "test",
      model: "deepseek-v4-flash",
      tools: ["read", "grep"],
      systemPrompt: "Body",
      filePath: "/tmp/worker.md",
    },
    "do work",
    "/tmp/prompt.md",
  );
  assert.deepEqual(args, [
    "--mode",
    "json",
    "-p",
    "--no-session",
    "--model",
    "deepseek-v4-flash",
    "--tools",
    "read,grep",
    "--append-system-prompt",
    "/tmp/prompt.md",
    "Task: do work",
  ]);
});
```

- [ ] **Step 3: 运行单元测试**

Run:

```bash
npx tsx --test templates/generated/subagent/subagent-core.test.ts
```

Expected: `pass 6`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add templates/generated/subagent
git commit -m "feat(templates): add subagent core logic"
```

---

### Task 4: 实现 Pi 适配层与 fake Pi 测试

**Files:**
- Create: `templates/generated/subagent/extensions/subagent.ts`
- Create: `templates/generated/subagent/subagent.test.ts`

- [ ] **Step 1: 创建 `subagent.ts`**

完整内容：

```ts
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  buildSubagentArgs,
  discoverAgents,
  extractFinalAssistantText,
  parseJsonLine,
  truncateText,
  type AgentConfig,
  type JsonEvent,
} from "./subagent-core";

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;
const DEFAULT_MAX_OUTPUT_BYTES = 50 * 1024;

export interface SubAgentOptions {
  agentsDir?: string;
  timeoutMs?: number;
  maxOutputBytes?: number;
  command?: string;
  /**
   * 可选：为 subagent 指定独立 Pi home。
   * 默认不设置，以继承父进程认证环境，避免丢失 API key。
   */
  piHome?: string;
}

interface RunResult {
  text: string;
  exitCode: number;
  stderr: string;
  truncated: boolean;
}

function getPiInvocation(
  args: string[],
  command?: string,
): { command: string; args: string[] } {
  if (command) return { command, args };

  const currentScript = process.argv[1];
  if (currentScript && existsSync(currentScript)) {
    return { command: process.execPath, args: [currentScript, ...args] };
  }

  const execName = basename(process.execPath).toLowerCase();
  if (!/^(node|bun)(\.exe)?$/.test(execName)) {
    return { command: process.execPath, args };
  }

  return {
    command: process.platform === "win32" ? "pi.cmd" : "pi",
    args,
  };
}

function runPiProcess(
  agent: AgentConfig,
  task: string,
  cwd: string,
  options: {
    timeoutMs: number;
    maxOutputBytes: number;
    command?: string;
    piHome?: string;
  },
  signal?: AbortSignal,
): Promise<RunResult> {
  return new Promise<RunResult>((resolve, reject) => {
    const promptDir = mkdtempSync(join(tmpdir(), "pi-subagent-prompt-"));
    const promptPath = join(promptDir, "system.md");
    writeFileSync(promptPath, agent.systemPrompt, "utf-8");

    const args = buildSubagentArgs(agent, task, promptPath);
    const invocation = getPiInvocation(args, options.command);
    const child: ChildProcess = spawn(invocation.command, invocation.args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        ...(options.piHome
          ? { PI_CODING_AGENT_DIR: options.piHome }
          : {}),
      },
    });

    let stdoutBuffer = "";
    let stderr = "";
    const events: JsonEvent[] = [];
    let finished = false;
    let timedOut = false;

    const cleanup = () => {
      rmSync(promptDir, { recursive: true, force: true });
    };

    const finish = (exitCode: number) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      cleanup();
      const finalText =
        extractFinalAssistantText(events) || stderr.trim() || "(no output)";
      const truncated = truncateText(finalText, options.maxOutputBytes);
      resolve({
        text: truncated.text,
        exitCode,
        stderr,
        truncated: truncated.truncated,
      });
    };

    const onAbort = () => {
      child.kill("SIGTERM");
      setTimeout(() => {
        if (!child.killed) child.kill("SIGKILL");
      }, 5000);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      onAbort();
    }, options.timeoutMs);

    if (signal) {
      if (signal.aborted) onAbort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }

    child.stdout?.on("data", (chunk: Buffer) => {
      stdoutBuffer += String(chunk);
      const lines = stdoutBuffer.split("\n");
      stdoutBuffer = lines.pop() ?? "";
      for (const line of lines) {
        const event = parseJsonLine(line);
        if (event) events.push(event);
      }
    });

    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += String(chunk);
    });

    child.on("error", (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      cleanup();
      reject(error);
    });

    child.on("close", (code) => {
      if (stdoutBuffer.trim()) {
        const event = parseJsonLine(stdoutBuffer);
        if (event) events.push(event);
      }
      finish(timedOut ? 124 : code ?? 1);
    });
  });
}

export function registerSubAgent(
  pi: ExtensionAPI,
  options: SubAgentOptions = {},
): void {
  const agentsDir = options.agentsDir ?? join(process.cwd(), "agents");
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;

  pi.registerTool({
    name: "run_subagent",
    label: "Run Subagent",
    description:
      "Delegate a task to a specialized agent defined in ./agents/*.md.",
    parameters: Type.Object({
      agent: Type.String({ description: "Agent name from ./agents/*.md" }),
      task: Type.String({ description: "Task to delegate" }),
    }),
    async execute(_id, params, signal, _onUpdate, ctx) {
      const agents = discoverAgents(agentsDir);
      const agent = agents.find((item) => item.name === params.agent);
      if (!agent) {
        const available = agents.map((item) => item.name).join(", ") || "(none)";
        return {
          content: [
            {
              type: "text",
              text: `Unknown agent "${params.agent}". Available: ${available}`,
            },
          ],
          details: { found: false },
          isError: true,
        };
      }

      const result = await runPiProcess(
        agent,
        params.task,
        ctx.cwd ?? process.cwd(),
        {
          timeoutMs,
          maxOutputBytes,
          command: options.command,
          piHome: options.piHome,
        },
        signal,
      );

      return {
        content: [{ type: "text", text: result.text }],
        details: {
          agent: agent.name,
          exitCode: result.exitCode,
          stderr: result.stderr,
          truncated: result.truncated,
        },
        isError: result.exitCode !== 0,
      };
    },
  });
}
```

- [ ] **Step 2: 创建 `subagent.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerSubAgent } from "./extensions/subagent.js";

function fakePi() {
  const tools: Array<Record<string, unknown>> = [];
  return {
    tools,
    registerTool(tool: Record<string, unknown>) {
      tools.push(tool);
    },
  } as any;
}

test("registerSubAgent registers run_subagent", () => {
  const pi = fakePi();
  const dir = mkdtempSync(join(tmpdir(), "pi-subagent-register-"));
  try {
    mkdirSync(dir, { recursive: true });
    registerSubAgent(pi, { agentsDir: dir });
    assert.ok(pi.tools.some((tool: any) => tool.name === "run_subagent"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("run_subagent reports unknown agent without spawning", async () => {
  const pi = fakePi();
  const dir = mkdtempSync(join(tmpdir(), "pi-subagent-unknown-"));
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "worker.md"),
      "---\nname: worker\ndescription: test\n---\n\nBody",
      "utf-8",
    );
    registerSubAgent(pi, { agentsDir: dir });
    const tool = pi.tools.find((item: any) => item.name === "run_subagent") as any;
    const result = await tool.execute(
      "id",
      { agent: "missing", task: "hello" },
      undefined,
      undefined,
      { cwd: dir },
    );
    assert.equal(result.isError, true);
    assert.ok(result.content[0].text.includes("Unknown agent"));
    assert.ok(result.content[0].text.includes("worker"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
```

- [ ] **Step 3: 运行 fake Pi 测试**

Run:

```bash
npx tsx --test templates/generated/subagent/subagent.test.ts
```

Expected: `pass 2`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add templates/generated/subagent
git commit -m "feat(templates): add subagent pi adapter"
```

---

### Task 5: 真实 DeepSeek E2E

**Files:**
- Create: `benchmark/e2e/subagent.test.ts`
- Modify: `package.json`

- [ ] **Step 1: 创建 `benchmark/e2e/subagent.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerSubAgent } from "../../templates/generated/subagent/extensions/subagent.js";

function fakePi() {
  const tools: Array<Record<string, unknown>> = [];
  return {
    tools,
    registerTool(tool: Record<string, unknown>) {
      tools.push(tool);
    },
  } as any;
}

test(
  "run_subagent completes a real DeepSeek task",
  { timeout: 180000 },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), "pi-subagent-e2e-"));
    try {
      mkdirSync(join(dir, "agents"), { recursive: true });
      writeFileSync(
        join(dir, "agents", "worker.md"),
        [
          "---",
          "name: worker",
          "description: E2E worker",
          "model: deepseek-v4-flash",
          "---",
          "",
          "You are a worker agent.",
          "Complete the task exactly.",
          "If asked to reply with a token, output only that token.",
          "",
        ].join("\n"),
        "utf-8",
      );

      const pi = fakePi();
      registerSubAgent(pi, {
        agentsDir: join(dir, "agents"),
        command: "pi",
        timeoutMs: 120000,
        maxOutputBytes: 50 * 1024,
      });

      const tool = pi.tools.find((item: any) => item.name === "run_subagent") as any;
      const result = await tool.execute(
        "id",
        { agent: "worker", task: "Reply with exactly SUBAGENT_OK" },
        undefined,
        undefined,
        { cwd: dir },
      );

      assert.equal(result.isError ?? false, false, JSON.stringify(result));
      assert.ok(
        String(result.content?.[0]?.text ?? "").includes("SUBAGENT_OK"),
        JSON.stringify(result),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
```

- [ ] **Step 2: 增加测试脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"test:e2e:subagent": "tsx --test benchmark/e2e/subagent.test.ts"
```

- [ ] **Step 3: 运行 E2E**

Run:

```bash
npm run test:e2e:subagent
```

Expected: `pass 1`、`fail 0`。

如果失败：

1. 先运行 `pi --provider deepseek --model deepseek-v4-flash --no-session -p "Say OK"` 确认认证；
2. 检查 `run_subagent` 返回的 `stderr` 和 `details`；
3. 确认 DeepSeek 模型名可用。

- [ ] **Step 4: Commit**

```bash
git add benchmark/e2e/subagent.test.ts package.json
git commit -m "test(e2e): verify subagent with deepseek"
```

---

### Task 6: Phase 2 完成验证

- [ ] **Step 1: 全量验证**

Run:

```bash
npm run check
npx tsx --test templates/generated/subagent/subagent-core.test.ts templates/generated/subagent/subagent.test.ts
npm run test:e2e:subagent
```

Expected: 全部通过。

- [ ] **Step 2: 确认无 runtime 依赖**

Run:

```bash
grep -rn "@pi-agent-builder/runtime" templates/generated/subagent || true
```

Expected: 无输出。

- [ ] **Step 3: Commit 修复项（如有）**

```bash
git add -A
git commit -m "chore: phase 2 verification fixes"
```

---

## Phase 2 完成标准

- [ ] `agents/README.md` 和 `agents/_example.md` 存在
- [ ] `subagent-core.ts` 纯逻辑可单测
- [ ] `subagent.ts` 注册 `run_subagent`
- [ ] fake Pi 测试通过
- [ ] 真实 DeepSeek E2E 返回 `SUBAGENT_OK`
- [ ] 生成物不 import runtime
