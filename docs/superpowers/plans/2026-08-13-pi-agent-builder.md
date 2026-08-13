# Pi Agent Builder — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `pi-agent-builder` — a Claude Code skill (meta-agent) that helps a zero-code user build a runnable Pi extension agent from scratch, with an automated benchmark that scores the skill's output (compile rate + eval rate + iteration).

**Architecture:** The skill is a set of Markdown references + TypeScript templates + a benchmark harness. The meta-agent itself is a protocol (`SKILL.md`) executed by the host agent (Claude Code); it reads capability references (L1-L3) and copies/adapts templates to emit a Pi extension project. The benchmark (`benchmark/run-benchmark.ts`) is a scoring harness that compiles and evals generated projects.

**Tech Stack:** Claude Code skills (`SKILL.md` + frontmatter), TypeScript, Pi extension API (`@earendil-works/pi-coding-agent`, TypeBox), Node, `tsx`, `tsc`.

**Environment prerequisites (verify before Task 1):**
- Node.js ≥ 18, npm
- `pi` CLI installed (for the load test in Task 12; optional but recommended): `npm install -g --ignore-scripts @earendil-works/pi-coding-agent`

---

## File Structure (locked)

```
E:\PyCharmprogram\pi everything\            ← repo root = skill root
├── SKILL.md                                 # 四阶段协议（核心 IP）
├── package.json                             # skill 的 dev 工具链（tsc/tsx/typebox/pi 类型）
├── tsconfig.json                            # 用于 typecheck 模板与生成物
├── .gitignore
├── references/
│   ├── pi-extension-api.md                  # API 总览 + 安装/加载命令
│   └── capabilities/
│       ├── L1-core-tools.md                 # registerTool + TypeBox + ToolResult（完整）
│       ├── L2-commands-state.md             # registerCommand + 有状态工具（完整）
│       ├── L3-interactive-ui.md             # ctx.ui.notify/select/custom（完整）
│       ├── L4-events-interception.md        # 目录 + 指针（stub）
│       └── L5-advanced.md                   # sub-agents/MCP/sandbox 目录 + 指针（stub）
├── templates/
│   ├── package.json                         # 生成物的 package.json（含 "pi" manifest）
│   ├── tsconfig.json                        # 生成物的 typecheck 配置
│   ├── README.md                            # 「两条命令跑起来」说明
│   ├── extensions/
│   │   ├── tools.ts                         # 纯工具函数（可单测）
│   │   └── agent.ts                         # default export，注册工具 + 命令
│   └── eval/
│       ├── cases.json                       # [{tool, input, expected}]
│       └── run-eval.ts                      # import tools，跑 cases，打印 X/N
├── benchmark/
│   ├── tasks/
│   │   ├── calculator-agent.md
│   │   ├── unit-converter-agent.md
│   │   ├── todo-agent.md
│   │   ├── weather-agent.md
│   │   └── word-count-agent.md
│   ├── outputs/                             # 元 agent 生成的每个项目放这里（按任务名）
│   ├── run-benchmark.ts                     # 编译 + 跑 eval + 出分 → results.json
│   └── results.json                         # 生成的分数量表（运行产物）
└── docs/superpowers/                        # spec + plan（已存在）
```

---

## Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `.gitignore`

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "pi-agent-builder",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "check": "tsc --noEmit",
    "benchmark": "tsx benchmark/run-benchmark.ts"
  },
  "devDependencies": {
    "@earendil-works/pi-coding-agent": "latest",
    "@sinclair/typebox": "latest",
    "@types/node": "latest",
    "tsx": "latest",
    "typescript": "latest"
  }
}
```

- [ ] **Step 2: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["templates/**/*.ts", "benchmark/**/*.ts"]
}
```

- [ ] **Step 3: Write `.gitignore`**

```
node_modules/
benchmark/outputs/
benchmark/results.json
```

- [ ] **Step 4: Install dependencies and verify**

Run: `npm install`
Expected: `node_modules/` created, no errors.

Run: `npx tsc --version`
Expected: prints a TypeScript version ≥ 5.0.

---

## Task 2: `references/pi-extension-api.md`

**Files:**
- Create: `references/pi-extension-api.md`

- [ ] **Step 1: Write the overview reference**

```markdown
# Pi Extension API — Overview

Pi (https://pi.dev) is a minimal agent harness. An "extension" is a TypeScript
module whose default export is a function receiving the `ExtensionAPI` (by
convention named `pi`). Inside that function you register tools, commands, and
event handlers.

## Loading / installing
- Load a single file: `pi -e path/to/ext.ts`
- Auto-discovered from: global `~/.pi/agent/extensions/`, project `.pi/extensions/`
- Package via `package.json` `"pi"` manifest and `pi install .` (see templates/package.json)
- TypeScript is loaded at runtime with jiti — no build step needed.

## Core signatures
- `pi.registerTool({ name, label, description, parameters, execute })` — LLM-callable tool
- `pi.registerCommand(name, { description, handler })` — slash command
- `pi.on(event, handler)` — lifecycle/tool events

## Tool result shape
```ts
{ content: [{ type: "text", text: string }] }
// optional: details (JSON, not shown to model), attachments
```

## Essential imports
```ts
import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
```

> See capabilities/L1-L5 for concrete, copy-pasteable patterns per layer.
> VERIFIED AGAINST: pi.dev docs + examples/ (2026-08). Anchor to the Pi version
> you install; the benchmark compile-rate metric guards against drift.
```

- [ ] **Step 2: Verify**

Run: `node -e "console.log(require('fs').existsSync('references/pi-extension-api.md'))"`
Expected: `true`

---

## Task 3: `references/capabilities/L1-core-tools.md`

**Files:**
- Create: `references/capabilities/L1-core-tools.md`

- [ ] **Step 1: Write the L1 reference (complete)**

````markdown
# L1 — Core Tools

LLM-callable tools via `registerTool`. This is the workhorse of any agent.

## Pattern: single tool

```ts
import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "calculate",
    label: "Calculator",
    description: "Evaluate a math expression",
    parameters: Type.Object({
      expression: Type.String({ description: "Math expression, e.g. '2+2'" }),
    }),
    async execute(_id, params) {
      const result = String(eval(params.expression));
      return { content: [{ type: "text", text: result }] };
    },
  });
}
```

## Pattern: multiple tools (one registerTool per tool)

Register each tool with its OWN TypeBox schema. Do NOT loop a single schema
over different tools — schemas differ per tool.

## TypeBox schemas
- `Type.String({ description })` — string input
- `Type.Number({ description })` — number input
- `Type.Object({ ... })` — required object of named params
- Add `description` to every field; the model reads them to decide how to call.

## ToolResult shape (return this from `execute`)
```ts
{ content: [{ type: "text", text: string }] }
```
`text` is the only thing the model sees. Put anything else in `details`.

## Rules
- `execute(_id, params)` receives an execution id and the typed `params`.
- `params` is typed by your TypeBox schema — destructure with confidence.
- Return a string result; the model then narrates it to the user.
````

- [ ] **Step 2: Verify**

Run: `node -e "console.log(require('fs').existsSync('references/capabilities/L1-core-tools.md'))"`
Expected: `true`

---

## Task 4: `references/capabilities/L2-commands-state.md`

**Files:**
- Create: `references/capabilities/L2-commands-state.md`

- [ ] **Step 1: Write the L2 reference (complete)**

````markdown
# L2 — Slash Commands & Stateful Tools

## Pattern: slash command

```ts
pi.registerCommand("greet", {
  description: "Greet the user",
  handler: async (args, ctx) => {
    const name = args.trim() || "World";
    ctx.ui.notify(`Hello, ${name}! 👋`, "success");
  },
});
```
Test by typing `/greet Alice` in the pi session.

## Pattern: stateful tool (closure state)

Keep state in a closure variable; reset per session start via `pi.on`:

```ts
export default function (pi: ExtensionAPI) {
  const items: string[] = [];

  pi.registerTool({
    name: "add_todo",
    label: "Add Todo",
    description: "Add an item to the todo list",
    parameters: Type.Object({ text: Type.String({ description: "Todo text" }) }),
    async execute(_id, params) {
      items.push(params.text);
      return { content: [{ type: "text", text: `Added: ${params.text}` }] };
    },
  });

  pi.registerTool({
    name: "list_todos",
    label: "List Todos",
    description: "List all todo items",
    parameters: Type.Object({}),
    async execute() {
      const text = items.length ? items.join("\n") : "(empty)";
      return { content: [{ type: "text", text }] };
    },
  });

  pi.on("session_start", async () => { items.length = 0; });
}
```

## Rules
- State lives in closure variables inside the default-export function.
- Reset state on `session_start` so a new conversation starts clean.
- Slash commands are user-facing; tools are model-facing. Use both where helpful.
````

- [ ] **Step 2: Verify**

Run: `node -e "console.log(require('fs').existsSync('references/capabilities/L2-commands-state.md'))"`
Expected: `true`

---

## Task 5: `references/capabilities/L3-interactive-ui.md`

**Files:**
- Create: `references/capabilities/L3-interactive-ui.md`

- [ ] **Step 1: Write the L3 reference (complete)**

````markdown
# L3 — Interactive UI

User-facing UI helpers on the command context `ctx`. Guard with `ctx.hasUI`.

## Pattern: notify

```ts
pi.registerCommand("status", {
  description: "Show status",
  handler: async (_args, ctx) => {
    if (ctx.hasUI) ctx.ui.notify("All good", "success");
  },
});
```

## Pattern: select (single choice)

```ts
pi.registerCommand("pick", {
  description: "Pick an option",
  handler: async (_args, ctx) => {
    const choice = await ctx.ui.select("Choose:", ["A", "B", "C"]);
    if (ctx.hasUI) ctx.ui.notify(`You chose ${choice}`, "info");
  },
});
```

## Pattern: custom / questionnaire

For multi-field input, use `ctx.ui.custom(...)` (see the Pi example
`questionnaire.ts`). Keep v1 usage to `notify` + `select`; `custom` is
available but rarely needed for simple agents.

## Rules
- Always check `ctx.hasUI` before touching `ctx.ui` (UI may be absent in RPC/print mode).
- `notify` message types: `"success" | "info" | "warning" | "error"`.
- UI helpers are for the USER, not for the model — keep model data in `content`.
````

- [ ] **Step 2: Verify**

Run: `node -e "console.log(require('fs').existsSync('references/capabilities/L3-interactive-ui.md'))"`
Expected: `true`

---

## Task 6: L4 + L5 stubs (directory + pointers)

**Files:**
- Create: `references/capabilities/L4-events-interception.md`
- Create: `references/capabilities/L5-advanced.md`

- [ ] **Step 1: Write L4 stub**

```markdown
# L4 — Events & Interception (directory + pointers)

MVP does NOT deep-integrate L4. This file documents the surface so the
capability library can grow without changing the protocol.

## API surface (pointers)
- `pi.on(event, handler)` — events: `session_start`, `tool_call`, `agent_start`,
  `agent_end`, `message_end`, `before_agent_start`, `context`.
- Tool override / permission gate — see Pi example `tool-override.ts` and
  `permission-gate.ts` in `packages/coding-agent/examples/extensions/`.
- Typed narrowing: `isToolCallEventType("bash", event)`.

## To promote to full coverage
Copy the example, verify against the installed Pi version, then replace this
stub with concrete patterns (as done for L1-L3).
```

- [ ] **Step 2: Write L5 stub**

```markdown
# L5 — Advanced (directory + pointers)

Out of scope for MVP. Documented so the capability library has a known
extension point.

## Surface (pointers)
- Sub-agents — `pi` example `subagents/` extension
- MCP integration — `pi` example MCP extension
- Sandboxing / plan mode — `pi` example `sandbox/`, plan-mode extension
- Background bash — intentionally not built-in; use tmux (per pi docs)

## To promote
Same promotion path as L4: verify against installed Pi version, then fill with
concrete copy-pasteable patterns.
```

- [ ] **Step 3: Verify**

Run: `node -e "const fs=require('fs');console.log(fs.existsSync('references/capabilities/L4-events-interception.md') && fs.existsSync('references/capabilities/L5-advanced.md'))"`
Expected: `true`

---

## Task 7: Template — pure tools

**Files:**
- Create: `templates/extensions/tools.ts`

- [ ] **Step 1: Write `templates/extensions/tools.ts`**

```ts
// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // Example tool. The meta-agent replaces/extends this with the agent's tools.
  echo(input) {
    return String(input.message ?? "");
  },
};
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`
Expected: no errors (typechecks against root tsconfig).

---

## Task 8: Template — extension wrapper

**Files:**
- Create: `templates/extensions/agent.ts`

- [ ] **Step 1: Write `templates/extensions/agent.ts`**

```ts
import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default function (pi: ExtensionAPI) {
  // One tool, explicitly registered with its own TypeBox schema.
  pi.registerTool({
    name: "echo",
    label: "Echo",
    description: "Echo the given message back to the user.",
    parameters: Type.Object({
      message: Type.String({ description: "The message to echo" }),
    }),
    async execute(_id, params) {
      const out = await tools.echo(params);
      return { content: [{ type: "text", text: out }] };
    },
  });

  // Optional slash command to prove the agent is alive.
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Hello from your agent! 👋", "success");
    },
  });
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`
Expected: no errors.

---

## Task 9: Template — package.json, tsconfig.json, README

**Files:**
- Create: `templates/package.json`
- Create: `templates/tsconfig.json`
- Create: `templates/README.md`

- [ ] **Step 1: Write `templates/package.json`**

```json
{
  "name": "my-agent",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "pi": {
    "extensions": ["./extensions/agent.ts"]
  }
}
```

- [ ] **Step 2: Write `templates/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["extensions/**/*.ts", "eval/**/*.ts"]
}
```

- [ ] **Step 3: Write `templates/README.md`**

```markdown
# My Agent

A Pi extension agent, built with pi-agent-builder.

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI. Watch the transcript to see its thinking and
tool calls.

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic) and `extensions/agent.ts`
  (Pi registration + system prompt wiring).
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`
```

- [ ] **Step 4: Verify**

Run: `node -e "const fs=require('fs');console.log(['package.json','tsconfig.json','README.md'].every(f=>fs.existsSync('templates/'+f)))"`
Expected: `true`

---

## Task 10: Template — eval

**Files:**
- Create: `templates/eval/cases.json`
- Create: `templates/eval/run-eval.ts`

- [ ] **Step 1: Write `templates/eval/cases.json`**

```json
[
  { "tool": "echo", "input": { "message": "hello world" }, "expected": "hello world" }
]
```

- [ ] **Step 2: Write `templates/eval/run-eval.ts`**

```ts
import { readFileSync } from "node:fs";
import { tools } from "../extensions/tools";

type Case = { tool: string; input: Record<string, unknown>; expected: string };

const cases = JSON.parse(
  readFileSync(new URL("./cases.json", import.meta.url), "utf-8")
) as Case[];

let passed = 0;
for (const c of cases) {
  const fn = tools[c.tool];
  if (!fn) {
    console.log(`FAIL ${c.tool}: tool not found`);
    continue;
  }
  const actual = String(await fn(c.input));
  const ok = actual === c.expected;
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${c.tool}: got "${actual}"`);
}

console.log(`\n${passed}/${cases.length} passed`);
process.exit(passed === cases.length ? 0 : 1);
```

- [ ] **Step 3: Verify the template eval runs**

Run: `npx tsx templates/eval/run-eval.ts`
Expected:
```
PASS echo: got "hello world"

1/1 passed
```
(exit code 0)

---

## Task 11: `SKILL.md` (the protocol)

**Files:**
- Create: `SKILL.md`

- [ ] **Step 1: Write `SKILL.md`**

```markdown
---
name: pi-agent-builder
description: Build a runnable Pi extension agent for a (possibly non-technical)
  user from scratch — clarify requirements, generate a TypeScript Pi extension,
  verify it runs, and iterate. Use when the user wants to "build an agent",
  "create a Pi agent", "make me a bot that does X", or turn an idea into a
  working local agent demo.
---

# Pi Agent Builder

You are a meta-agent. Your job is to help a (possibly non-technical) user build
a working agent demo from scratch. The deliverable is a Pi extension project
(TypeScript) they can run locally with two commands.

Follow these phases in order. Do not skip a phase. Do not generate code before
Phase 1 is complete.

## Phase 1 — Clarify (always first)

Ask up to 4 questions (one compact block):
1. What should it do? (one sentence)
2. What goes in, what comes out? (inputs / outputs)
3. Does it need external tools or APIs? (weather, search, calculator, ...)
4. What does "done" look like? (used to build the eval)

Restate a 3-4 line spec and confirm before proceeding.

## Phase 2 — Generate

READ these references BEFORE writing any code:
- references/pi-extension-api.md  (required)
- references/capabilities/L1-core-tools.md  (required)
- references/capabilities/L2-commands-state.md  (only if state/commands needed)
- references/capabilities/L3-interactive-ui.md  (only if UI needed)

Map the spec to:
- tools (L1) with TypeBox schemas — one tool per input/output pair or external call
- a system prompt describing behavior
- a slash command (optional, L2)
- README.md
- eval/cases.json + eval/run-eval.ts

Copy the structure from templates/ verbatim, then fill agent-specific parts
(tools, prompt, cases). NEVER invent API — copy patterns from references.

## Phase 3 — Verify

Before handing over:
1. Typecheck: `npx tsc --noEmit`
2. Run eval: `npx tsx eval/run-eval.ts` — all cases must pass
3. Tell the user the two commands: `cd <project> && pi install . && pi`

## Phase 4 — Iterate

When the user says "I want it to do Y instead":
1. Diagnose which layer changed: prompt (L1) / tool schema (L1) / new tool
   (L1-L2) / UI (L3)
2. Make the MINIMAL change to the relevant file
3. Re-run eval
4. Confirm

Never regenerate the whole project for a small change. Prefer minimal diffs.

## Guardrails
- Never write code without a verified pattern; read the reference first.
- Keep generated projects within L1-L3 (tools, state, commands, UI). Advanced
  (sub-agents, MCP, sandbox) is out of scope — point to L5-advanced.md.
- Always include eval/ so the user gets a concrete "passes" signal.
```

- [ ] **Step 2: Verify frontmatter parses**

Run: `node -e "const s=require('fs').readFileSync('SKILL.md','utf8');console.log(s.startsWith('---') && s.indexOf('name: pi-agent-builder')>0)"`
Expected: `true`

---

## Task 12: Benchmark tasks (5 fixed requirements)

**Files:**
- Create: `benchmark/tasks/calculator-agent.md`
- Create: `benchmark/tasks/unit-converter-agent.md`
- Create: `benchmark/tasks/todo-agent.md`
- Create: `benchmark/tasks/weather-agent.md`
- Create: `benchmark/tasks/word-count-agent.md`

- [ ] **Step 1: Write the 5 task files**

`benchmark/tasks/calculator-agent.md`:
```markdown
# calculator-agent
- 目标：做一个计算器 agent。
- 输入：一个数学表达式（如 "2+2"）。
- 输出：计算结果字符串。
- 工具：calculate(expression) → 结果。
- 能力层：L1。
- 成功标准（eval）：calculate("2+2") → "4"；calculate("3*3") → "9"。
```

`benchmark/tasks/unit-converter-agent.md`:
```markdown
# unit-converter-agent
- 目标：做单位换算 agent（长度）。
- 输入：value + from + to（如 1, "km", "m"）。
- 输出：换算结果字符串。
- 工具：convert(value, from, to) → 结果。
- 能力层：L1。
- 成功标准（eval）：convert(1,"km","m") → "1000"；convert(100,"cm","m") → "1"。
```

`benchmark/tasks/todo-agent.md`:
```markdown
# todo-agent
- 目标：做待办管家 agent。
- 输入：添加待办的文本；列出命令。
- 输出：已添加确认；待办列表。
- 工具：add_todo(text)；list_todos()。有状态。
- 能力层：L2。
- 成功标准（eval）：add_todo("买牛奶") 后 list_todos() 包含 "买牛奶"。
```

`benchmark/tasks/weather-agent.md`:
```markdown
# weather-agent
- 目标：做天气查询 agent（模拟数据，无真实 API）。
- 输入：城市名。
- 输出：该城市天气字符串。
- 工具：get_weather(city) → 天气字符串。
- 能力层：L1。
- 成功标准（eval）：get_weather("北京") 结果包含 "北京"。
```

`benchmark/tasks/word-count-agent.md`:
```markdown
# word-count-agent
- 目标：做文本统计 agent。
- 输入：一段文本。
- 输出：字数统计结果。
- 工具：count(text) → 统计结果字符串。
- 能力层：L1。
- 成功标准（eval）：count("hello world") 结果包含 "2"。
```

- [ ] **Step 2: Verify**

Run: `node -e "const fs=require('fs');const t=fs.readdirSync('benchmark/tasks');console.log(t.length===5)"`
Expected: `true`

---

## Task 13: Benchmark runner

**Files:**
- Create: `benchmark/run-benchmark.ts`

- [ ] **Step 1: Write `benchmark/run-benchmark.ts`**

```ts
import { execSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUTPUTS = new URL("./outputs/", import.meta.url).pathname;
const tasks = readdirSync(OUTPUTS, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

type Result = {
  task: string;
  compile: "pass" | "fail";
  evalPassed: number | null;
  evalTotal: number | null;
};

const results: Result[] = [];

for (const task of tasks) {
  const dir = join(OUTPUTS, task);
  let compile: "pass" | "fail" = "fail";
  let evalPassed: number | null = null;
  let evalTotal: number | null = null;

  try {
    execSync("npx tsc --noEmit", { cwd: dir, stdio: "pipe" });
    compile = "pass";
  } catch {
    compile = "fail";
  }

  if (compile === "pass") {
    try {
      const out = execSync("npx tsx eval/run-eval.ts", {
        cwd: dir,
        stdio: "pipe",
        encoding: "utf-8",
      });
      const m = out.match(/(\d+)\/(\d+) passed/);
      if (m) { evalPassed = Number(m[1]); evalTotal = Number(m[2]); }
    } catch (e: any) {
      const m = String(e.stdout ?? "").match(/(\d+)\/(\d+) passed/);
      if (m) { evalPassed = Number(m[1]); evalTotal = Number(m[2]); }
    }
  }

  results.push({ task, compile, evalPassed, evalTotal });
}

const total = results.length;
const compileRate = total
  ? results.filter((r) => r.compile === "pass").length / total
  : 0;
const evaled = results.filter((r) => r.evalTotal !== null);
const evalRate = evaled.length
  ? evaled.reduce((s, r) => s + (r.evalPassed! / r.evalTotal!), 0) / evaled.length
  : 0;

const summary = { compileRate, evalRate, results };
writeFileSync(join(OUTPUTS, "..", "results.json"), JSON.stringify(summary, null, 2));

console.table(results);
console.log(`\nCompile pass rate: ${(compileRate * 100).toFixed(0)}%`);
console.log(`Eval pass rate: ${(evalRate * 100).toFixed(0)}%`);
```

- [ ] **Step 2: Verify it runs on an empty outputs dir**

Run: `mkdir -p benchmark/outputs && npx tsx benchmark/run-benchmark.ts`
Expected: prints an empty table, `Compile pass rate: 0%`, and writes `benchmark/results.json` with `{"compileRate":0,"evalRate":0,"results":[]}`.

---

## Task 14: Root README (project overview + demo script)

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`**

```markdown
# pi-agent-builder

一个元 agent skill：让零代码用户从零搭建出一个可运行的 Pi 扩展 agent。
用户在自己熟悉的 agent（如 Claude Code）里唤起本 skill，经过「澄清 → 生成
→ 验证 → 迭代」，拿到一个能本地跑起来的 agent demo（TypeScript Pi 扩展）。

## 快速开始（演示）
1. 在本目录（skill）里用宿主 agent 发起：「帮我做一个计算器 agent」。
2. 宿主 agent 按 SKILL.md 四阶段协议澄清需求、生成项目到 `benchmark/outputs/<name>/`。
3. 生成的项目内：`pi install . && pi` 即可运行。
4. 跑分：`npm run benchmark` → 输出编译通过率 + eval 通过率 → `benchmark/results.json`。

## 结构
- `SKILL.md` — 元 agent 协议（澄清/生成/验证/迭代）
- `references/capabilities/` — Pi 扩展 API 能力分级库（L1-L3 完整，L4-L5 预留）
- `templates/` — 生成物的骨架（纯工具 tools.ts + 注册 agent.ts + eval）
- `benchmark/` — 固定测评任务集 + 评分 harness

## 可量化指标（benchmark）
- 编译通过率：生成的扩展过 `tsc --noEmit` 的比例
- eval 通过率：生成项目自带 eval 的平均通过率
- 迭代收敛：加一个工具的最小 diff 轮数（见 design spec §6）

## 技术栈
Claude Code skills、TypeScript、Pi（@earendil-works/pi-coding-agent）、TypeBox、
Node、tsx、tsc。
```

- [ ] **Step 2: Verify**

Run: `node -e "console.log(require('fs').existsSync('README.md'))"`
Expected: `true`

---

## Task 15: Full verification + commit MVP

**Files:**
- Modify: (none — verification only)

- [ ] **Step 1: Typecheck everything**

Run: `npm run check`
Expected: no errors.

- [ ] **Step 2: Template eval smoke test**

Run: `npx tsx templates/eval/run-eval.ts`
Expected: `1/1 passed`.

- [ ] **Step 3: Benchmark harness smoke test (empty)**

Run: `npm run benchmark`
Expected: `Compile pass rate: 0%`, `Eval pass rate: 0%`, `results.json` written.

- [ ] **Step 4: Commit the MVP**

Run:
```
git add -A
git commit -m "feat: pi-agent-builder MVP (skill + references + templates + benchmark)"
```
Expected: one commit on `master` (local only, no push).

---

## Self-Review Notes

- **Spec coverage:** §2 (structure) → Tasks 1-10; §3 (workflow) → Task 11; §5
  (capability library L1-L3 complete, L4-L5 stubs) → Tasks 2-6; §6 (benchmark:
  compile + eval + iteration) → Tasks 12-13 (iteration metric is measured by
  running the skill manually in Phase 4, documented in README); §8 tech stack →
  Task 1; §10 milestones M1-M4 map to Tasks 1-10, 11, 12-13, 14-15.
- **Placeholders:** none — every code block is complete.
- **Type consistency:** `tools` map shape (`Record<string,(input)=>string>`) is
  consistent across `tools.ts`, `agent.ts`, and `run-eval.ts`; `Case` shape in
  `run-eval.ts` matches `cases.json`.
- **Deferred by explicit user instruction:** intermediate commits omitted; only
  one commit at MVP completion (Task 15). "Iteration convergence" metric is
  human-in-the-loop (Phase 4), so it is not automated in the harness — documented
  as such rather than faked.
