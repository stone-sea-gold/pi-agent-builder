# Runtime 生成器库接入指南（宿主侧）

本文件指导宿主 agent 如何使用 runtime 生成器库。

## 核心原则

> runtime 包是**宿主侧构建工具库**，不进入生成物。
> 生成 agent 必须是自包含的。

## 可用的 Generator

| Generator | ID | 输出 |
|---|---|---|
| `subagentGenerator` | `capability.subagent` | `extensions/subagent.ts`、`extensions/subagent-core.ts`、`agents/` |
| `mcpGenerator` | `capability.mcp` | `extensions/mcp.ts`、`extensions/mcp-core.ts`、`mcp.example.json` |
| `skillsGenerator` | `capability.skills` | `skills/README.md`、`skills/_example/SKILL.md`；宿主还需合并 `pi.skills` 并参考 `INTEGRATION.md` |
| `planModeGenerator` | `capability.plan-mode` | `extensions/plan-mode.ts`、`extensions/plan-mode-core.ts` |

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
} from "@pi-agent-builder/runtime";

const registry = new GeneratorRegistry();
registry.register(subagentGenerator);
registry.register(mcpGenerator);
registry.register(skillsGenerator);

const files = await registry.generate("capability.mcp", {
  agentName: "my-agent",
  outputDir: "/path/to/generated",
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

> 注意：模板化 generator 不再消费运行时的 `testMode` / `servers` 等 config；config 参数仅为保持 `CapabilityGenerator` 接口兼容而保留，实际产物以 `templates/generated/` 为准。

## 快照验证

```bash
npm run verify:templates
```

该命令验证每个 generator 输出的能力文件与 `templates/generated/<capability>/` 中列出的文件子集一致。`templates/generated/` 是安装分发时使用的权威来源。

## 约束

- 生成物不得依赖宿主侧 runtime 包，也不得把它写入生成物的 `package.json`；
- 用户需要修改时，宿主 agent 重新调用对应 generator；
- 不要把所有 generator 都默认执行，只执行用户需求对应的能力；
- 只生成四项目标能力：MCP、Skill、Subagent、Plan Mode；不要生成 sandbox。
