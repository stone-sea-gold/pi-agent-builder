# Plugin Library & Local Process Isolation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an open plugin library (`runtime/`) that provides a plugin registry, capability plugin skeletons (MCP, Sub-agent), and an agent-to-agent isolation manager with an initial "independent process + independent working directory + isolated Pi home" backend.

**Architecture:** The plugin library lives in `runtime/` as a local TypeScript package named `@pi-agent-builder/runtime`. It exports plugin contracts, a `PluginRegistry`, an `IsolationManager`, and the first isolation backend (`local-process`). Generated agents can later depend on it via a `file:` dependency. The initial backend spawns a separate `pi` process per agent, sets a per-agent `cwd`, and isolates Pi state by setting `PI_CODING_AGENT_DIR`.

**Tech Stack:** TypeScript, Node.js `child_process`, `@earendil-works/pi-coding-agent` types, Node's built-in test runner (`node:test`), `tsx`.

---

## File Structure

```text
runtime/
├── package.json
├── README.md
├── src/
│   ├── index.ts
│   ├── types.ts
│   ├── registry.ts
│   ├── capabilities/
│   │   ├── mcp.ts
│   │   └── subagent.ts
│   └── isolation/
│       ├── types.ts
│       ├── manager.ts
│       └── backends/
│           └── local-process.ts
└── tests/
    ├── helpers.ts
    ├── registry.test.ts
    ├── capabilities.test.ts
    ├── isolation-manager.test.ts
    └── local-process.test.ts
```

---

### Task 1: Scaffold `runtime/` package and include it in root typecheck

**Files:**
- Create: `runtime/package.json`
- Create: `runtime/src/types.ts`
- Create: `runtime/src/index.ts`
- Modify: `tsconfig.json`

- [ ] **Step 1: Create `runtime/package.json`**

```json
{
  "name": "@pi-agent-builder/runtime",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": {
    "test": "tsx --test tests/**/*.test.ts"
  },
  "dependencies": {
    "@earendil-works/pi-coding-agent": "0.84.1",
    "@sinclair/typebox": "0.34.52"
  }
}
```

- [ ] **Step 2: Create `runtime/src/types.ts`**

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export interface PluginContext {
  pi: ExtensionAPI;
  config: Record<string, unknown>;
}

export interface PiAgentPlugin {
  id: string;
  name: string;
  version: string;
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}
```

- [ ] **Step 3: Create `runtime/src/index.ts`**

```ts
export * from "./types.js";
export { PluginRegistry } from "./registry.js";
export { IsolationManager } from "./isolation/manager.js";
export { createLocalProcessBackend } from "./isolation/backends/local-process.js";
export { createMCPCapability } from "./capabilities/mcp.js";
export { createSubAgentCapability } from "./capabilities/subagent.js";
```

- [ ] **Step 4: Modify `tsconfig.json` to include runtime**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": ["node"]
  },
  "include": ["templates/**/*.ts", "benchmark/**/*.ts", "runtime/**/*.ts"]
}
```

- [ ] **Step 5: Verify typecheck**

Run: `npm run check`
Expected: exit 0, no TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add runtime/package.json runtime/src/types.ts runtime/src/index.ts tsconfig.json
git commit -m "feat(runtime): scaffold plugin library package"
```

---

### Task 2: Implement PluginRegistry

**Files:**
- Create: `runtime/src/registry.ts`
- Test: `runtime/tests/registry.test.ts`
- Modify: `runtime/src/index.ts` (already exports)

- [ ] **Step 1: Write failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { PluginRegistry } from "../src/registry.js";
import type { PiAgentPlugin } from "../src/types.js";

function makePlugin(id = "p1"): PiAgentPlugin {
  return {
    id,
    name: id,
    version: "0.0.1",
    activate: async () => {},
  };
}

test("register and list plugins", () => {
  const registry = new PluginRegistry();
  registry.register(makePlugin("a"));
  registry.register(makePlugin("b"));
  assert.equal(registry.list().length, 2);
});

test("register duplicate id throws", () => {
  const registry = new PluginRegistry();
  registry.register(makePlugin("a"));
  assert.throws(() => registry.register(makePlugin("a")), /already registered/);
});

test("activate calls plugin.activate", async () => {
  const registry = new PluginRegistry();
  let activated = 0;
  registry.register({
    ...makePlugin("a"),
    activate: async () => { activated++; },
  });
  await registry.activateAll({} as any);
  assert.equal(activated, 1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test runtime/tests/registry.test.ts`
Expected: FAIL, `PluginRegistry` not found.

- [ ] **Step 3: Implement `runtime/src/registry.ts`**

```ts
import type { PiAgentPlugin, PluginContext } from "./types.js";

export class PluginRegistry {
  private readonly plugins = new Map<string, PiAgentPlugin>();

  register(plugin: PiAgentPlugin): void {
    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin already registered: ${plugin.id}`);
    }
    this.plugins.set(plugin.id, plugin);
  }

  get(id: string): PiAgentPlugin | undefined {
    return this.plugins.get(id);
  }

  list(): PiAgentPlugin[] {
    return [...this.plugins.values()];
  }

  async activateAll(ctx: PluginContext): Promise<void> {
    for (const plugin of this.plugins.values()) {
      await plugin.activate(ctx);
    }
  }

  async deactivateAll(): Promise<void> {
    for (const plugin of this.plugins.values()) {
      await plugin.deactivate?.();
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test runtime/tests/registry.test.ts`
Expected: PASS, 3 tests passed.

- [ ] **Step 5: Commit**

```bash
git add runtime/src/registry.ts runtime/tests/registry.test.ts
git commit -m "feat(runtime): add plugin registry"
```

---

### Task 3: Implement isolation types and IsolationManager

**Files:**
- Create: `runtime/src/isolation/types.ts`
- Create: `runtime/src/isolation/manager.ts`
- Test: `runtime/tests/isolation-manager.test.ts`

- [ ] **Step 1: Write failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { IsolationManager } from "../src/isolation/manager.js";
import type { IsolationBackend, AgentInstance, AgentInstanceConfig } from "../src/isolation/types.js";

function fakeBackend(): IsolationBackend {
  return {
    id: "fake",
    async createInstance(config: AgentInstanceConfig): Promise<AgentInstance> {
      return { id: config.id, cwd: config.cwd, piHome: config.piHome, status: "running" };
    },
    async destroyInstance(instance: AgentInstance): Promise<void> {
      instance.status = "stopped";
    },
  };
}

test("register backend and create instance", async () => {
  const manager = new IsolationManager();
  manager.registerBackend(fakeBackend());
  const instance = await manager.createInstance("fake", {
    id: "a",
    cwd: "/tmp/a",
    piHome: "/tmp/a/.pi",
  });
  assert.equal(instance.id, "a");
  assert.equal(instance.status, "running");
});

test("destroy instance delegates to backend", async () => {
  const manager = new IsolationManager();
  manager.registerBackend(fakeBackend());
  const instance = await manager.createInstance("fake", {
    id: "a",
    cwd: "/tmp/a",
    piHome: "/tmp/a/.pi",
  });
  await manager.destroyInstance(instance);
  assert.equal(instance.status, "stopped");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test runtime/tests/isolation-manager.test.ts`
Expected: FAIL, `IsolationManager` not found.

- [ ] **Step 3: Implement `runtime/src/isolation/types.ts`**

```ts
import type { ChildProcess } from "node:child_process";

export interface AgentInstanceConfig {
  id: string;
  cwd: string;
  piHome: string;
  backendId?: string;
  extensionPath?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface AgentInstance {
  id: string;
  cwd: string;
  piHome: string;
  status: "created" | "running" | "stopped" | "failed";
  process?: ChildProcess;
  pid?: number;
  logs: string[];
}

export interface IsolationBackend {
  id: string;
  createInstance(config: AgentInstanceConfig): Promise<AgentInstance>;
  destroyInstance(instance: AgentInstance): Promise<void>;
}
```

- [ ] **Step 4: Implement `runtime/src/isolation/manager.ts`**

```ts
import type { AgentInstance, AgentInstanceConfig, IsolationBackend } from "./types.js";

export class IsolationManager {
  private readonly backends = new Map<string, IsolationBackend>();

  registerBackend(backend: IsolationBackend): void {
    if (this.backends.has(backend.id)) {
      throw new Error(`Backend already registered: ${backend.id}`);
    }
    this.backends.set(backend.id, backend);
  }

  getBackend(id: string): IsolationBackend | undefined {
    return this.backends.get(id);
  }

  listBackends(): IsolationBackend[] {
    return [...this.backends.values()];
  }

  async createInstance(backendId: string, config: AgentInstanceConfig): Promise<AgentInstance> {
    const backend = this.backends.get(backendId);
    if (!backend) throw new Error(`Unknown backend: ${backendId}`);
    return backend.createInstance(config);
  }

  async destroyInstance(instance: AgentInstance): Promise<void> {
    const backend = this.backends.get(instance.id);
    // For a real implementation, AgentInstance should carry backendId.
    // This skeleton is replaced in Task 4 with a backend-aware instance wrapper.
    for (const b of this.backends.values()) {
      if (b.id === (instance as any).backendId) {
        return b.destroyInstance(instance);
      }
    }
    throw new Error("No backend found for instance");
  }
}
```

> Note: The above `destroyInstance` is intentionally simplified for the first TDD cycle. Task 4 will adjust `AgentInstance` to include `backendId`, then update the manager accordingly.

- [ ] **Step 5: Update `AgentInstance` to include `backendId`**

Modify `runtime/src/isolation/types.ts`:

```ts
export interface AgentInstance {
  id: string;
  backendId: string;
  cwd: string;
  piHome: string;
  status: "created" | "running" | "stopped" | "failed";
  process?: ChildProcess;
  pid?: number;
  logs: string[];
}
```

Modify fake backend in test:

```ts
async createInstance(config: AgentInstanceConfig): Promise<AgentInstance> {
  return {
    id: config.id,
    backendId: "fake",
    cwd: config.cwd,
    piHome: config.piHome,
    status: "running",
    logs: [],
  };
}
```

Modify manager `destroyInstance`:

```ts
async destroyInstance(instance: AgentInstance): Promise<void> {
  const backend = this.backends.get(instance.backendId);
  if (!backend) throw new Error(`No backend found for instance: ${instance.backendId}`);
  return backend.destroyInstance(instance);
}
```

- [ ] **Step 6: Run tests**

Run: `npx tsx --test runtime/tests/isolation-manager.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add runtime/src/isolation/types.ts runtime/src/isolation/manager.ts runtime/tests/isolation-manager.test.ts
git commit -m "feat(runtime): add isolation manager"
```

---

### Task 4: Implement LocalProcess isolation backend

**Files:**
- Create: `runtime/src/isolation/backends/local-process.ts`
- Test: `runtime/tests/local-process.test.ts`

- [ ] **Step 1: Write failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLocalProcessBackend } from "../src/isolation/backends/local-process.js";

test("local process backend starts and stops a child process", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-agent-runtime-"));
  const backend = createLocalProcessBackend();
  const instance = await backend.createInstance({
    id: "test-agent",
    backendId: "local-process",
    cwd: base,
    piHome: join(base, ".pi"),
    command: process.execPath,
    args: ["-e", "setInterval(() => {}, 1000)"],
  });

  assert.equal(instance.status, "running");
  assert.ok(instance.pid);

  await backend.destroyInstance(instance);
  assert.equal(instance.status, "stopped");
  rmSync(base, { recursive: true, force: true });
});

test("local process backend sets PI_CODING_AGENT_DIR", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-agent-runtime-"));
  const backend = createLocalProcessBackend();
  const piHome = join(base, "custom-pi-home");
  const seen: string[] = [];

  const instance = await backend.createInstance({
    id: "env-test",
    backendId: "local-process",
    cwd: base,
    piHome,
    command: process.execPath,
    args: ["-e", "console.log(process.env.PI_CODING_AGENT_DIR)"],
    env: { PI_CODING_AGENT_DIR: piHome },
  });

  instance.process?.stdout?.on("data", (chunk) => seen.push(String(chunk)));
  await new Promise((resolve) => setTimeout(resolve, 300));
  await backend.destroyInstance(instance);

  assert.ok(seen.some((line) => line.includes(piHome)));
  rmSync(base, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test runtime/tests/local-process.test.ts`
Expected: FAIL, `createLocalProcessBackend` not found.

- [ ] **Step 3: Implement `runtime/src/isolation/backends/local-process.ts`**

```ts
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { AgentInstance, AgentInstanceConfig, IsolationBackend } from "../types.js";

const DEFAULT_COMMAND = "pi";
const DEFAULT_ARGS: string[] = [];
const KILL_TIMEOUT_MS = 2000;

async function stopProcess(child: ChildProcess): Promise<void> {
  if (!child.pid) return;
  child.kill("SIGTERM");
  await new Promise<void>((resolvePromise) => {
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolvePromise();
    }, KILL_TIMEOUT_MS);
    child.once("exit", () => {
      clearTimeout(timer);
      resolvePromise();
    });
  });
}

export function createLocalProcessBackend(): IsolationBackend {
  return {
    id: "local-process",

    async createInstance(config: AgentInstanceConfig): Promise<AgentInstance> {
      const cwd = resolve(config.cwd);
      const piHome = resolve(config.piHome);
      mkdirSync(cwd, { recursive: true });
      mkdirSync(piHome, { recursive: true });

      const command = config.command ?? DEFAULT_COMMAND;
      const args = config.args ?? DEFAULT_ARGS;
      const extensionArgs = config.extensionPath ? ["-e", config.extensionPath] : [];

      const child = spawn(command, [...extensionArgs, ...args], {
        cwd,
        stdio: ["ignore", "pipe", "pipe"],
        env: {
          ...process.env,
          ...config.env,
          PI_CODING_AGENT_DIR: piHome,
        },
      });

      const logs: string[] = [];
      child.stdout?.on("data", (chunk) => logs.push(String(chunk)));
      child.stderr?.on("data", (chunk) => logs.push(String(chunk)));

      const instance: AgentInstance = {
        id: config.id,
        backendId: "local-process",
        cwd,
        piHome,
        status: "running",
        process: child,
        pid: child.pid,
        logs,
      };

      return instance;
    },

    async destroyInstance(instance: AgentInstance): Promise<void> {
      if (instance.process) {
        await stopProcess(instance.process);
      }
      instance.status = "stopped";
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test runtime/tests/local-process.test.ts`
Expected: PASS, 2 tests passed.

- [ ] **Step 5: Commit**

```bash
git add runtime/src/isolation/backends/local-process.ts runtime/tests/local-process.test.ts
git commit -m "feat(runtime): add local process isolation backend"
```

---

### Task 5: Implement MCP and Sub-agent capability plugin skeletons

**Files:**
- Create: `runtime/src/capabilities/mcp.ts`
- Create: `runtime/src/capabilities/subagent.ts`
- Test: `runtime/tests/capabilities.test.ts`

- [ ] **Step 1: Write failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createMCPCapability } from "../src/capabilities/mcp.js";
import { createSubAgentCapability } from "../src/capabilities/subagent.js";

function fakePi() {
  const tools: any[] = [];
  return {
    tools,
    registerTool(tool: any) {
      tools.push(tool);
    },
  };
}

test("MCP capability registers mcp_echo tool in test mode", async () => {
  const pi = fakePi() as any;
  const plugin = createMCPCapability({ testMode: true, servers: [] });
  await plugin.activate({ pi, config: {} });
  assert.equal(pi.tools.some((t: any) => t.name === "mcp_echo"), true);
});

test("Sub-agent capability registers run_subagent tool", async () => {
  const pi = fakePi() as any;
  const plugin = createSubAgentCapability({ testMode: true });
  await plugin.activate({ pi, config: {} });
  assert.equal(pi.tools.some((t: any) => t.name === "run_subagent"), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test runtime/tests/capabilities.test.ts`
Expected: FAIL, capability modules not found.

- [ ] **Step 3: Implement `runtime/src/capabilities/mcp.ts`**

```ts
import { Type } from "@sinclair/typebox";
import type { PiAgentPlugin } from "../types.js";

export interface MCPCapabilityConfig {
  testMode?: boolean;
  servers: Array<{ name: string; command?: string; url?: string; env?: Record<string, string> }>;
}

export function createMCPCapability(config: MCPCapabilityConfig): PiAgentPlugin {
  return {
    id: "capability.mcp",
    name: "MCP Capability",
    version: "0.1.0",
    async activate(ctx) {
      if (!config.testMode) {
        // Real MCP wiring will be added later.
        return;
      }
      ctx.pi.registerTool({
        name: "mcp_echo",
        label: "MCP Echo",
        description: "Test MCP tool in test mode.",
        parameters: Type.Object({
          message: Type.String({ description: "Message to echo" }),
        }),
        async execute(_id, params) {
          return {
            content: [{ type: "text", text: `mcp-echo: ${params.message}` }],
            details: undefined,
          };
        },
      });
    },
  };
}
```

- [ ] **Step 4: Implement `runtime/src/capabilities/subagent.ts`**

```ts
import { Type } from "@sinclair/typebox";
import type { PiAgentPlugin } from "../types.js";

export interface SubAgentCapabilityConfig {
  testMode?: boolean;
  agentsDir?: string;
  maxParallel?: number;
  maxOutputBytes?: number;
}

export function createSubAgentCapability(config: SubAgentCapabilityConfig): PiAgentPlugin {
  return {
    id: "capability.subagent",
    name: "Sub-agent Capability",
    version: "0.1.0",
    async activate(ctx) {
      const testMode = config.testMode ?? false;
      ctx.pi.registerTool({
        name: "run_subagent",
        label: "Run Subagent",
        description: "Run a task in a separate agent context.",
        parameters: Type.Object({
          agent: Type.String({ description: "Agent name" }),
          task: Type.String({ description: "Task description" }),
        }),
        async execute(_id, params) {
          if (testMode) {
            return {
              content: [{ type: "text", text: `[test-mode] ${params.agent} completed: ${params.task}` }],
              details: { mode: "test" },
            };
          }
          return {
            content: [{ type: "text", text: `Would run ${params.agent} on task: ${params.task}` }],
            details: undefined,
          };
        },
      });
    },
  };
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx tsx --test runtime/tests/capabilities.test.ts`
Expected: PASS, 2 tests passed.

- [ ] **Step 6: Commit**

```bash
git add runtime/src/capabilities/mcp.ts runtime/src/capabilities/subagent.ts runtime/tests/capabilities.test.ts
git commit -m "feat(runtime): add MCP and subagent capability plugin skeletons"
```

---

### Task 6: Add runtime README and example

**Files:**
- Create: `runtime/README.md`
- Create: `runtime/examples/start-isolated-agent.ts`

- [ ] **Step 1: Create `runtime/README.md`**

```markdown
# @pi-agent-builder/runtime

Open plugin library for pi-agent-builder.

## Features

- Plugin registry
- MCP and Sub-agent capability plugin skeletons
- IsolationManager with local-process backend

## Usage

```ts
import { IsolationManager, createLocalProcessBackend } from "@pi-agent-builder/runtime";

const manager = new IsolationManager();
manager.registerBackend(createLocalProcessBackend());

const agent = await manager.createInstance("local-process", {
  id: "my-agent",
  cwd: "/tmp/my-agent",
  piHome: "/tmp/my-agent/.pi",
  extensionPath: "/path/to/extensions/agent.ts",
});

console.log(agent.pid);
await manager.destroyInstance(agent);
```

## Plugin API

See `src/types.ts`.
```

- [ ] **Step 2: Create `runtime/examples/start-isolated-agent.ts`**

```ts
import { IsolationManager, createLocalProcessBackend } from "../src/index.js";

const manager = new IsolationManager();
manager.registerBackend(createLocalProcessBackend());

const agent = await manager.createInstance("local-process", {
  id: "example-agent",
  cwd: "/tmp/pi-agent-example",
  piHome: "/tmp/pi-agent-example/.pi",
  command: process.execPath,
  args: ["-e", "console.log('isolated agent started')"],
});

console.log(`Started agent ${agent.id} with pid ${agent.pid}`);
await new Promise((resolve) => setTimeout(resolve, 500));
await manager.destroyInstance(agent);
console.log("Stopped agent");
```

- [ ] **Step 3: Run example**

Run: `npx tsx runtime/examples/start-isolated-agent.ts`
Expected: prints `Started agent example-agent with pid ...` and `Stopped agent`.

- [ ] **Step 4: Commit**

```bash
git add runtime/README.md runtime/examples/start-isolated-agent.ts
git commit -m "docs(runtime): add README and example"
```

---

### Task 7: Verify full suite and commit final

**Files:**
- Modify: none (verification only)

- [ ] **Step 1: Run typecheck**

Run: `npm run check`
Expected: exit 0.

- [ ] **Step 2: Run all runtime tests**

Run: `npx tsx --test runtime/tests/**/*.test.ts`
Expected: all tests pass.

- [ ] **Step 3: Run repository benchmark**

Run: `npm run benchmark`
Expected: existing 5 task results remain 100%.

- [ ] **Step 4: Commit any remaining changes**

```bash
git add -A
git commit -m "feat(runtime): complete plugin library initial implementation"
```

---

## Self-Review

- **Spec coverage:** plugin registry, capability skeletons, isolation manager, local-process backend, isolated Pi home, open plugin architecture, future backend extension points.
- **Placeholder scan:** no TBDs; real code is provided for every task.
- **Type consistency:** `AgentInstance` includes `backendId`; `IsolationManager` uses it; capability plugins use `PluginContext`.
