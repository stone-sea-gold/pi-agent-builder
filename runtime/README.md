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

## Capabilities

- `createMCPCapability` — MCP tool access (testMode + real mode skeleton)
- `createSubAgentCapability` — isolated sub-agent execution
- `createSkillsCapability` — runtime skill discover/read/create
- `IsolationSandbox` / `InstancePool` — run multiple isolated agents concurrently

## Isolation Sandbox

```ts
import { createIsolationSandbox } from "@pi-agent-builder/runtime";

const sandbox = createIsolationSandbox({ maxParallel: 4 });
const instances = await sandbox.runAll(
  [
    { id: "a", cwd: "/tmp/a", piHome: "/tmp/a/.pi" },
    { id: "b", cwd: "/tmp/b", piHome: "/tmp/b/.pi" },
  ],
  async (instance) => {
    console.log(instance.pid);
  },
);
```

## Generator Library

Runtime also provides host-side generators that emit self-contained code for generated agents.

```ts
import { GeneratorRegistry, mcpGenerator, writeGeneratedFiles } from "@pi-agent-builder/runtime";

const registry = new GeneratorRegistry();
registry.register(mcpGenerator);

const files = await registry.generate("capability.mcp", {
  agentName: "my-agent",
  outputDir: "./out",
}, { testMode: true, servers: [] });

writeGeneratedFiles("./out", files);
```

Generated files do **not** import `@pi-agent-builder/runtime`.
