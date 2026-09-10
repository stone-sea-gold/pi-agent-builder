# runtime

Host-side build library for pi-agent-builder. It is **not** a runtime dependency of generated agents.

## Features

- Generator library that emits self-contained code for generated agents
- IsolationManager with local-process backend
- InstancePool for bounded concurrent instances

## Isolation

```ts
import { IsolationManager, createLocalProcessBackend, InstancePool } from "./src/index.js";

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

`IsolationManager` runs each generated agent in its own process with an independent
cwd / Pi home, while `InstancePool` caps concurrency and queues the rest.

## Generator Library

Runtime provides host-side generators that emit self-contained code for generated agents.

```ts
import { GeneratorRegistry, mcpGenerator, writeGeneratedFiles } from "./src/index.js";

const registry = new GeneratorRegistry();
registry.register(mcpGenerator);

const files = await registry.generate("capability.mcp", {
  agentName: "my-agent",
  outputDir: "./out",
}, { testMode: true, servers: [] });

writeGeneratedFiles("./out", files);
```

Generated files do **not** import the runtime package.
