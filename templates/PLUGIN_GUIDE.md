# Runtime 生成器库接入指南（宿主侧）

本文件指导宿主 agent 如何使用 `@pi-agent-builder/runtime` 生成器库。

## 核心原则

> `@pi-agent-builder/runtime` 是**宿主侧构建工具库**，不进入生成物。
> 生成 agent 必须是自包含的，不得 import `@pi-agent-builder/runtime`。

## 可用的 Generator

| Generator | ID | 用途 |
|---|---|---|
| `subagentGenerator` | `capability.subagent` | 生成 `extensions/subagent.ts` |
| `mcpGenerator` | `capability.mcp` | 生成 `extensions/mcp.ts` |
| `skillsGenerator` | `capability.skills` | 生成 `extensions/skills-core.ts` + `extensions/skills.ts` |
| `sandboxGenerator` | `capability.sandbox` | 生成 `extensions/sandbox.ts` |
| `planModeGenerator` | `capability.plan-mode` | 生成 `extensions/plan-mode-core.ts` + `extensions/plan-mode.ts` |

## 调用方式

宿主 agent（或构建脚本）直接 import runtime 并调用 generator：

```ts
import {
  GeneratorRegistry,
  subagentGenerator,
  mcpGenerator,
  skillsGenerator,
  writeGeneratedFiles,
} from "@pi-agent-builder/runtime";

const registry = new GeneratorRegistry();
registry.register(subagentGenerator);
registry.register(mcpGenerator);
registry.register(skillsGenerator);

const files = await registry.generate("capability.mcp", {
  agentName: "my-agent",
  outputDir: "/path/to/generated",
}, {
  testMode: true,
  servers: [],
});

writeGeneratedFiles("/path/to/generated", files);
```

## 修改已有 agent

使用局部更新：

```ts
import { applyPartialUpdate } from "@pi-agent-builder/runtime";

const result = applyPartialUpdate("/path/to/generated", files);
// result.written = 有变化的文件
// result.skipped = 未变化的文件
```

## 约束

- 生成物不得 import `@pi-agent-builder/runtime`；
- 用户需要修改时，宿主 agent 重新调用对应 generator；
- 不要把所有 generator 都默认执行，只执行用户需求对应的能力。
