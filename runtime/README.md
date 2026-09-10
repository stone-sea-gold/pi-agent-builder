# runtime

Host-side build library for pi-agent-builder. It is **not** a runtime dependency of generated agents.

## Features

- Generator library that emits self-contained code for generated agents
- `SubagentRunner` for host-side subagent process/concurrency infrastructure

## SubagentRunner

```ts
import { SubagentRunner } from "./src/index.js";

const runner = new SubagentRunner({ maxParallel: 4, timeoutMs: 10 * 60 * 1000, maxOutputBytes: 50 * 1024 });

const result = await runner.run({
  id: "my-agent",
  cwd: "/tmp/my-agent",
  piHome: "/tmp/my-agent/.pi",
  command: "pi",
  args: ["--mode", "json", "-p", "--no-session", "Task: ..."],
});

console.log(result.exitCode, result.stdout, result.stderr);
```

- `exitCode: 124` means the subagent timed out.
- `maxOutputBytes` applies to captured stdout; stderr is not truncated.

`SubagentRunner` runs subagent processes in isolation, caps concurrency, applies timeouts, truncates output, and cleans up process trees.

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
