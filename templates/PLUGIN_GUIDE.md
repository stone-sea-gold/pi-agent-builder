# Runtime 生成器库接入指南（宿主侧）

本文件指导宿主 agent 如何使用 runtime 生成器库。

## 核心原则

> runtime 包是**宿主侧构建工具库**，不进入生成物。
> 生成 agent 必须是自包含的。

## 可用的 Generator

| Generator | ID | 用途 |
|---|---|---|
| `subagentGenerator` | `capability.subagent` | 生成 `extensions/subagent.ts` |
| `mcpGenerator` | `capability.mcp` | 生成 `extensions/mcp.ts` |
| `skillsGenerator` | `capability.skills` | 生成 `extensions/skills-core.ts` + `extensions/skills.ts` |
| `planModeGenerator` | `capability.plan-mode` | 生成 `extensions/plan-mode-core.ts` + `extensions/plan-mode.ts` |

## 调用方式

宿主 agent（或构建脚本）直接 import 宿主侧 runtime 包并调用 generator（该依赖只存在于宿主侧，
不写入生成物的 `package.json`）：

```ts
import {
  GeneratorRegistry,
  subagentGenerator,
  mcpGenerator,
  skillsGenerator,
  writeGeneratedFiles,
} from "<host-runtime-package>";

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
import { applyPartialUpdate } from "<host-runtime-package>";

const result = applyPartialUpdate("/path/to/generated", files);
// result.written = 有变化的文件
// result.skipped = 未变化的文件
```

## 约束

- 生成物不得依赖宿主侧 runtime 包，也不得把它写入生成物的 `package.json`；
- 用户需要修改时，宿主 agent 重新调用对应 generator；
- 不要把所有 generator 都默认执行，只执行用户需求对应的能力。
