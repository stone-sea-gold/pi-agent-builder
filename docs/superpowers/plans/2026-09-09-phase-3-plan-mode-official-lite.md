# Phase 3 — Plan Mode PM-Official-lite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 生成物自带精简版 Plan Mode：`/plan` 切换只读、`/todos` 查看进度、bash allowlist、`Plan:` 步骤提取、`[DONE:n]` 跟踪。

**Architecture:** 直接复用 Pi 官方 `plan-mode/utils.ts` 作为 `plan-mode-core.ts`；`plan-mode.ts` 只保留官方示例的核心行为，去掉 flag、快捷键、status、widget、会话持久化和上下文注入。

**Tech Stack:** TypeScript、`typebox` 不需要、`node:test`、`tsx`、Pi `ExtensionAPI`、官方 plan-mode 示例。

---

### Task 1: 复制官方 plan-mode 纯逻辑

**Files:**
- Read: `node_modules/@earendil-works/pi-coding-agent/examples/extensions/plan-mode/utils.ts`
- Create: `templates/generated/plan-mode/extensions/plan-mode-core.ts`
- Create: `templates/generated/plan-mode/plan-mode-core.test.ts`

- [ ] **Step 1: 复制官方 utils**

Run:

```bash
mkdir -p templates/generated/plan-mode/extensions
cp node_modules/@earendil-works/pi-coding-agent/examples/extensions/plan-mode/utils.ts \
   templates/generated/plan-mode/extensions/plan-mode-core.ts
```

- [ ] **Step 2: 验证导出**

Run:

```bash
grep -n "^export" templates/generated/plan-mode/extensions/plan-mode-core.ts
```

Expected: 至少包含：

```text
export function isSafeCommand
export interface TodoItem
export function extractTodoItems
export function extractDoneSteps
export function markCompletedSteps
```

- [ ] **Step 3: 创建 `plan-mode-core.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractDoneSteps,
  extractTodoItems,
  isSafeCommand,
  markCompletedSteps,
} from "./extensions/plan-mode-core.js";

test("isSafeCommand allows read-only commands", () => {
  assert.equal(isSafeCommand("cat README.md"), true);
  assert.equal(isSafeCommand("grep -n todo src/index.ts"), true);
  assert.equal(isSafeCommand("git status"), true);
});

test("isSafeCommand blocks destructive commands", () => {
  assert.equal(isSafeCommand("rm -rf /tmp/x"), false);
  assert.equal(isSafeCommand("git commit -m test"), false);
  assert.equal(isSafeCommand("npm install"), false);
  assert.equal(isSafeCommand("sudo reboot"), false);
});

test("extractTodoItems extracts numbered plan steps", () => {
  const items = extractTodoItems(
    "Plan:\n1. Read the parser\n2. Add validation\n3. Run tests",
  );
  assert.equal(items.length, 3);
  assert.equal(items[0].step, 1);
  assert.equal(items[0].completed, false);
});

test("extractDoneSteps and markCompletedSteps track progress", () => {
  const items = extractTodoItems("Plan:\n1. First\n2. Second");
  assert.deepEqual(extractDoneSteps("[DONE:1] [DONE:2]"), [1, 2]);
  const count = markCompletedSteps("[DONE:1]", items);
  assert.equal(count, 1);
  assert.equal(items[0].completed, true);
  assert.equal(items[1].completed, false);
});
```

- [ ] **Step 4: 运行 core 测试**

Run:

```bash
npx tsx --test templates/generated/plan-mode/plan-mode-core.test.ts
```

Expected: `pass 4`、`fail 0`。

- [ ] **Step 5: Commit**

```bash
git add templates/generated/plan-mode
git commit -m "feat(templates): add plan-mode core helpers"
```

---

### Task 2: 实现精简版 plan-mode adapter

**Files:**
- Create: `templates/generated/plan-mode/extensions/plan-mode.ts`
- Create: `templates/generated/plan-mode/plan-mode.test.ts`

- [ ] **Step 1: 创建 `plan-mode.ts`**

完整内容：

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  extractTodoItems,
  isSafeCommand,
  markCompletedSteps,
  type TodoItem,
} from "./plan-mode-core";

const PLAN_BLOCKED_TOOLS = new Set<string>(["write", "edit"]);

export interface PlanModeOptions {
  disabledTools?: string[];
  commandName?: string;
}

function messageText(message: unknown): string {
  const content = (message as { content?: unknown } | undefined)?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter(
        (part): part is { type: string; text: string } =>
          typeof part === "object" &&
          part !== null &&
          (part as { type?: unknown }).type === "text" &&
          typeof (part as { text?: unknown }).text === "string",
      )
      .map((part) => part.text)
      .join("\n");
  }
  return "";
}

export function registerPlanMode(
  pi: ExtensionAPI,
  options: PlanModeOptions = {},
): void {
  const disabledTools = new Set(
    options.disabledTools ?? [...PLAN_BLOCKED_TOOLS],
  );
  const commandName = options.commandName ?? "plan";

  let enabled = false;
  let todos: TodoItem[] = [];
  let toolsBeforePlanMode: string[] | undefined;

  const enterPlanMode = () => {
    if (toolsBeforePlanMode === undefined) {
      toolsBeforePlanMode = pi.getActiveTools();
    }
    pi.setActiveTools(
      toolsBeforePlanMode.filter((name) => !disabledTools.has(name)),
    );
  };

  const leavePlanMode = () => {
    if (toolsBeforePlanMode !== undefined) {
      pi.setActiveTools(toolsBeforePlanMode);
    }
    toolsBeforePlanMode = undefined;
  };

  pi.registerCommand(commandName, {
    description: "Toggle plan mode (read-only exploration)",
    handler: async (_args, ctx) => {
      enabled = !enabled;
      if (enabled) {
        enterPlanMode();
        if (ctx.hasUI) {
          ctx.ui.notify("Plan mode enabled (read-only)", "info");
        }
      } else {
        leavePlanMode();
        if (ctx.hasUI) {
          ctx.ui.notify("Plan mode disabled (full access)", "info");
        }
      }
    },
  });

  pi.registerCommand("todos", {
    description: "Show current plan progress",
    handler: async (_args, ctx) => {
      const text = todos.length
        ? todos
            .map(
              (item) =>
                `${item.completed ? "[x]" : "[ ]"} ${item.step}. ${item.text}`,
            )
            .join("\n")
        : "(no plan steps yet)";
      if (ctx.hasUI) {
        ctx.ui.notify(text, "info");
      }
    },
  });

  pi.on("tool_call", async (event) => {
    if (!enabled) return undefined;

    if (disabledTools.has(event.toolName)) {
      return {
        block: true,
        reason: "Tool disabled in plan mode",
      };
    }

    if (event.toolName === "bash") {
      const command = String(
        (event.input as Record<string, unknown>).command ?? "",
      );
      if (!isSafeCommand(command)) {
        return {
          block: true,
          reason: `Plan mode: command blocked (not allowlisted): ${command}`,
        };
      }
    }

    return undefined;
  });

  pi.on("message_end", async (event) => {
    const text = messageText(event.message);
    if (!text) return undefined;

    const extracted = extractTodoItems(text);
    if (extracted.length > 0) {
      todos = extracted;
    }

    if (todos.length > 0) {
      markCompletedSteps(text, todos);
    }

    return undefined;
  });
}
```

- [ ] **Step 2: 创建 `plan-mode.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerPlanMode } from "./extensions/plan-mode.js";

function fakePi() {
  const commands = new Map<string, any>();
  const handlers = new Map<string, any[]>();
  let activeTools = ["read", "bash", "write", "edit"];
  const notifications: string[] = [];

  const pi = {
    commands,
    handlers,
    notifications,
    registerCommand(name: string, definition: any) {
      commands.set(name, definition);
    },
    on(event: string, handler: any) {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
    },
    getActiveTools() {
      return [...activeTools];
    },
    setActiveTools(tools: string[]) {
      activeTools = [...tools];
    },
    activeTools() {
      return [...activeTools];
    },
  } as any;

  return pi;
}

function fakeCtx(pi: any) {
  return {
    hasUI: true,
    ui: {
      notify(message: string) {
        pi.notifications.push(message);
      },
    },
  } as any;
}

test("plan mode disables write and edit", async () => {
  const pi = fakePi();
  registerPlanMode(pi);
  const ctx = fakeCtx(pi);

  await pi.commands.get("plan").handler([], ctx);
  assert.ok(!pi.activeTools().includes("write"));
  assert.ok(!pi.activeTools().includes("edit"));

  await pi.commands.get("plan").handler([], ctx);
  assert.ok(pi.activeTools().includes("write"));
  assert.ok(pi.activeTools().includes("edit"));
});

test("plan mode blocks dangerous bash and allows safe bash", async () => {
  const pi = fakePi();
  registerPlanMode(pi);
  const ctx = fakeCtx(pi);
  const handler = pi.handlers.get("tool_call")[0];
  await pi.commands.get("plan").handler([], ctx);

  const blocked = await handler(
    { toolName: "bash", input: { command: "rm -rf /tmp/x" } },
    ctx,
  );
  assert.equal(blocked.block, true);

  const allowed = await handler(
    { toolName: "bash", input: { command: "cat README.md" } },
    ctx,
  );
  assert.equal(allowed, undefined);
});

test("plan mode extracts plan steps and done markers", async () => {
  const pi = fakePi();
  registerPlanMode(pi);
  const ctx = fakeCtx(pi);
  const handler = pi.handlers.get("message_end")[0];

  await handler(
    {
      message: {
        role: "assistant",
        content: "Plan:\n1. Read parser\n2. Add validation",
      },
    },
    ctx,
  );
  await pi.commands.get("todos").handler([], ctx);
  assert.ok(
    pi.notifications.some(
      (message: string) =>
        message.includes("Read parser") && message.includes("Add validation"),
    ),
  );

  await handler(
    {
      message: {
        role: "assistant",
        content: "[DONE:1]",
      },
    },
    ctx,
  );
  await pi.commands.get("todos").handler([], ctx);
  const last = pi.notifications[pi.notifications.length - 1];
  assert.ok(last.includes("[x] 1."));
  assert.ok(last.includes("[ ] 2."));
});
```

- [ ] **Step 3: 运行 adapter 测试**

Run:

```bash
npx tsx --test templates/generated/plan-mode/plan-mode.test.ts
```

Expected: `pass 3`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add templates/generated/plan-mode
git commit -m "feat(templates): add lite plan-mode adapter"
```

---

### Task 3: 真实 Pi RPC E2E

**Files:**
- Create: `benchmark/e2e/plan-mode.test.ts`

- [ ] **Step 1: 创建 `benchmark/e2e/plan-mode.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  installLocalPackage,
  PiRpcClient,
} from "./helpers/pi-rpc.js";

test(
  "pi loads plan-mode commands from a generated package",
  { timeout: 60000 },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "pi-plan-mode-e2e-"));
    const project = join(base, "project");
    const piHome = join(base, "pi-home");
    mkdirSync(join(project, "extensions"), { recursive: true });

    writeFileSync(
      join(project, "package.json"),
      JSON.stringify(
        {
          name: "plan-mode-e2e",
          version: "0.1.0",
          private: true,
          pi: {
            extensions: ["./extensions/agent.ts"],
          },
          peerDependencies: {
            "@earendil-works/pi-coding-agent": "*",
            typebox: "*",
          },
        },
        null,
        2,
      ) + "\n",
      "utf-8",
    );

    writeFileSync(
      join(project, "extensions", "agent.ts"),
      [
        'import { registerPlanMode } from "./plan-mode";',
        'import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";',
        "",
        "export default function (pi: ExtensionAPI) {",
        "  registerPlanMode(pi);",
        "}",
        "",
      ].join("\n"),
      "utf-8",
    );

    // 复制本阶段生成的 plan-mode 文件
    const sourceDir = join(
      process.cwd(),
      "templates/generated/plan-mode/extensions",
    );
    for (const file of ["plan-mode.ts", "plan-mode-core.ts"]) {
      writeFileSync(
        join(project, "extensions", file),
        readFileSync(join(sourceDir, file), "utf-8"),
        "utf-8",
      );
    }

    let client: PiRpcClient | undefined;
    try {
      installLocalPackage(project, piHome);
      client = new PiRpcClient(project, { PI_CODING_AGENT_DIR: piHome });
      const commands = await client.getCommands();
      assert.ok(
        commands.some((command) => command.name === "plan"),
        JSON.stringify(commands),
      );
      assert.ok(
        commands.some((command) => command.name === "todos"),
        JSON.stringify(commands),
      );
    } finally {
      client?.close();
      rmSync(base, { recursive: true, force: true });
    }
  },
);
```

- [ ] **Step 2: 增加测试脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"test:e2e:plan-mode": "tsx --test benchmark/e2e/plan-mode.test.ts"
```

- [ ] **Step 3: 运行 E2E**

Run:

```bash
npm run test:e2e:plan-mode
```

Expected: `pass 1`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add benchmark/e2e/plan-mode.test.ts package.json
git commit -m "test(e2e): verify plan-mode commands load"
```

---

### Task 4: Phase 3 完成验证

- [ ] **Step 1: 全量验证**

Run:

```bash
npm run check
npx tsx --test templates/generated/plan-mode/plan-mode-core.test.ts templates/generated/plan-mode/plan-mode.test.ts
npm run test:e2e:plan-mode
```

Expected: 全部通过。

- [ ] **Step 2: 确认没有超出范围的能力**

Run:

```bash
grep -rn "registerFlag\|registerShortcut\|setStatus\|setWidget\|appendEntry" templates/generated/plan-mode || true
```

Expected: 无输出。

- [ ] **Step 3: Commit 修复项（如有）**

```bash
git add -A
git commit -m "chore: phase 3 verification fixes"
```

---

## Phase 3 完成标准

- [ ] `plan-mode-core.ts` 来自官方 `utils.ts`
- [ ] `/plan` 可切换只读模式
- [ ] `/todos` 可显示进度
- [ ] 危险 bash 被 block
- [ ] 安全 bash 放行
- [ ] `Plan:` 步骤和 `[DONE:n]` 可跟踪
- [ ] 真实 Pi RPC 能看到 `plan` 和 `todos` 命令
- [ ] 无 flag / shortcut / status / widget / 持久化代码
