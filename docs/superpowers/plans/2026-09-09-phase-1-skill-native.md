# Phase 1 — SK-Native Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让生成物通过 Pi 原生 Skills 系统自动发现 `./skills/<name>/SKILL.md`，不实现任何自定义 skill 工具。

**Architecture:** `templates/generated/skills/` 提供 `skills/` 目录模板和 `package.json` fragment；宿主 agent 复制目录并合并 `pi.skills` 配置；E2E 用真实 Pi RPC `get_commands` 验证 `/skill:<name>` 已注册。

**Tech Stack:** TypeScript、Node.js `node:test`、`tsx`、Pi RPC mode、`@earendil-works/pi-coding-agent@0.84.1`。

---

### Task 1: 创建 skill 模板文件

**Files:**
- Create: `templates/generated/skills/skills/README.md`
- Create: `templates/generated/skills/skills/_example/SKILL.md`

- [ ] **Step 1: 创建 `templates/generated/skills/skills/README.md`**

完整内容：

```markdown
# Skills

本目录用于存放当前 agent 的 Skill。

## 目录结构

每个 skill 一个目录：

```text
skills/
└── my-skill/
    └── SKILL.md
```

## SKILL.md 格式

```markdown
---
name: my-skill
description: 一句话说明这个 skill 做什么、什么时候使用
---

这里写 skill 的详细指令。
```

## 使用方式

1. 把自己的 skill 目录复制到本目录下；
2. 确认目录内包含 `SKILL.md`；
3. 启动 Pi 后，Pi 会自动发现 skill；
4. 在对话中使用：

```text
/skill:my-skill
```

## 安全提示

Skill 可以指示模型执行任意操作，包括读取文件、执行 bash、调用工具。
只使用你信任的 skill，并在使用前检查 `SKILL.md` 内容。
```

- [ ] **Step 2: 创建 `templates/generated/skills/skills/_example/SKILL.md`**

完整内容：

```markdown
---
name: example
description: 示例 skill，用于验证 skill 发现和调用链路
---

当用户要求使用示例 skill 时，回复：

> example skill loaded successfully.
```

- [ ] **Step 3: Commit**

```bash
git add templates/generated/skills
git commit -m "feat(templates): add native skill template"
```

---

### Task 2: 创建 package.json fragment 与集成说明

**Files:**
- Create: `templates/generated/skills/package.fragment.json`
- Create: `templates/generated/skills/INTEGRATION.md`

- [ ] **Step 1: 创建 `package.fragment.json`**

完整内容：

```json
{
  "pi": {
    "skills": ["./skills"]
  }
}
```

- [ ] **Step 2: 创建 `INTEGRATION.md`**

完整内容：

```markdown
# Skill capability integration

宿主 agent 在生成物中启用 Skill 时：

1. 复制 `skills/` 目录到生成物根目录；
2. 读取 `package.fragment.json`；
3. 把 `pi.skills` 合并进生成物 `package.json`；
4. 不要生成 `list_skills`、`read_skill`、`use_skill`、`create_skill` 等自定义工具；
5. 在 `USER_MANUAL.md` 中加入 `/skill:<name>` 的说明。

合并示例：

```json
{
  "pi": {
    "extensions": ["./extensions/agent.ts"],
    "skills": ["./skills"]
  }
}
```
```

- [ ] **Step 3: 验证 JSON 语法**

Run:

```bash
node -e "JSON.parse(require('fs').readFileSync('templates/generated/skills/package.fragment.json','utf8')); console.log('ok')"
```

Expected: `ok`

- [ ] **Step 4: Commit**

```bash
git add templates/generated/skills
git commit -m "docs(templates): document native skill integration"
```

---

### Task 3: 实现 Pi RPC 测试辅助

**Files:**
- Create: `benchmark/e2e/helpers/pi-rpc.ts`

- [ ] **Step 1: 创建 `benchmark/e2e/helpers/pi-rpc.ts`**

完整内容：

```ts
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from "node:child_process";

export interface RpcMessage {
  type?: string;
  id?: string;
  command?: string;
  success?: boolean;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface RpcCommandInfo {
  name: string;
  description?: string;
  source?: string;
  path?: string;
}

export function piCommand(): string {
  return process.platform === "win32" ? "pi.cmd" : "pi";
}

export function installLocalPackage(cwd: string, piHome: string): void {
  execFileSync(piCommand(), ["install", ".", "-l"], {
    cwd,
    env: { ...process.env, PI_CODING_AGENT_DIR: piHome },
    stdio: "pipe",
  });
}

export class PiRpcClient {
  private readonly child: ChildProcessWithoutNullStreams;
  private buffer = "";
  private readonly messages: RpcMessage[] = [];
  private readonly waiters: Array<{
    predicate: (message: RpcMessage) => boolean;
    resolve: (message: RpcMessage) => void;
    timer: NodeJS.Timeout;
  }> = [];
  private nextId = 1;

  constructor(cwd: string, env: NodeJS.ProcessEnv = {}) {
    this.child = spawn(
      piCommand(),
      ["--mode", "rpc", "--no-session", "--approve"],
      {
        cwd,
        env: { ...process.env, ...env },
        stdio: ["pipe", "pipe", "pipe"],
      },
    ) as ChildProcessWithoutNullStreams;

    this.child.stdout.on("data", (chunk: Buffer) => {
      this.onData(String(chunk));
    });

    this.child.stderr.on("data", () => {
      // 测试失败时 stderr 由调用方通过 close/错误信息体现
    });
  }

  private onData(chunk: string): void {
    this.buffer += chunk;
    const lines = this.buffer.split("\n");
    this.buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let message: RpcMessage;
      try {
        message = JSON.parse(trimmed) as RpcMessage;
      } catch {
        continue;
      }
      this.messages.push(message);
      for (let i = this.waiters.length - 1; i >= 0; i--) {
        const waiter = this.waiters[i];
        if (!waiter.predicate(message)) continue;
        clearTimeout(waiter.timer);
        this.waiters.splice(i, 1);
        waiter.resolve(message);
      }
    }
  }

  send(command: Record<string, unknown>): string {
    const id = String(this.nextId++);
    this.child.stdin.write(`${JSON.stringify({ ...command, id })}\n`);
    return id;
  }

  waitFor(
    predicate: (message: RpcMessage) => boolean,
    timeoutMs = 15000,
  ): Promise<RpcMessage> {
    const existing = this.messages.find(predicate);
    if (existing) return Promise.resolve(existing);

    return new Promise<RpcMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Timeout waiting for RPC message"));
      }, timeoutMs);
      this.waiters.push({ predicate, resolve, timer });
    });
  }

  async getCommands(timeoutMs = 15000): Promise<RpcCommandInfo[]> {
    const id = this.send({ type: "get_commands" });
    const response = await this.waitFor(
      (message) =>
        message.type === "response" &&
        message.id === id &&
        message.command === "get_commands",
      timeoutMs,
    );
    if (!response.success) {
      throw new Error(`get_commands failed: ${JSON.stringify(response)}`);
    }
    const data = response.data as { commands?: RpcCommandInfo[] } | undefined;
    return data?.commands ?? [];
  }

  close(): void {
    this.child.kill("SIGTERM");
  }
}
```

- [ ] **Step 2: 运行类型检查**

Run:

```bash
npm run check
```

Expected: exit 0。

- [ ] **Step 3: Commit**

```bash
git add benchmark/e2e/helpers/pi-rpc.ts
git commit -m "test(e2e): add pi rpc helper"
```

---

### Task 4: 实现 SK-Native E2E 测试

**Files:**
- Create: `benchmark/e2e/skills.test.ts`
- Modify: `package.json`

- [ ] **Step 1: 创建 `benchmark/e2e/skills.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  installLocalPackage,
  PiRpcClient,
} from "./helpers/pi-rpc.js";

test("pi discovers native skill from ./skills", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-skill-e2e-"));
  const project = join(base, "project");
  const piHome = join(base, "pi-home");
  mkdirSync(join(project, "skills", "test-skill"), { recursive: true });

  writeFileSync(
    join(project, "package.json"),
    JSON.stringify(
      {
        name: "skill-e2e",
        version: "0.1.0",
        private: true,
        pi: {
          skills: ["./skills"],
        },
      },
      null,
      2,
    ) + "\n",
    "utf-8",
  );

  writeFileSync(
    join(project, "skills", "test-skill", "SKILL.md"),
    [
      "---",
      "name: test-skill",
      "description: Skill E2E test",
      "---",
      "",
      "Reply with SKILL_OK.",
      "",
    ].join("\n"),
    "utf-8",
  );

  let client: PiRpcClient | undefined;
  try {
    installLocalPackage(project, piHome);
    client = new PiRpcClient(project, { PI_CODING_AGENT_DIR: piHome });
    const commands = await client.getCommands();
    assert.ok(
      commands.some((command) => command.name === "skill:test-skill"),
      `expected skill:test-skill in ${JSON.stringify(commands)}`,
    );
  } finally {
    client?.close();
    rmSync(base, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: 增加测试脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"test:e2e:skills": "tsx --test benchmark/e2e/skills.test.ts"
```

- [ ] **Step 3: 运行 E2E 测试**

Run:

```bash
npm run test:e2e:skills
```

Expected: `pass 1`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add benchmark/e2e/skills.test.ts package.json
git commit -m "test(e2e): verify native skill discovery"
```

---

### Task 5: Phase 1 完成验证

- [ ] **Step 1: 跑完整验证**

Run:

```bash
npm run check
npm run test:e2e:skills
```

Expected:

- `npm run check` exit 0
- `test:e2e:skills` 通过

- [ ] **Step 2: 确认没有自定义 skill 工具**

Run:

```bash
grep -rn "list_skills\|read_skill\|use_skill\|create_skill" templates/generated/skills || true
```

Expected: 无输出。

- [ ] **Step 3: Commit 修复项（如有）**

```bash
git add -A
git commit -m "chore: phase 1 verification fixes"
```

---

## Phase 1 完成标准

- [ ] `templates/generated/skills/skills/README.md` 存在
- [ ] `templates/generated/skills/skills/_example/SKILL.md` 存在
- [ ] `package.fragment.json` 包含 `pi.skills`
- [ ] 没有自定义 skill 工具
- [ ] `npm run test:e2e:skills` 通过
- [ ] `npm run check` 通过
