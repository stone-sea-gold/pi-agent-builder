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
