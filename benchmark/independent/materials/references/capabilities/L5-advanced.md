# L5 — Advanced

L5 覆盖 sub-agents、Skills、MCP、Sandbox、Plan Mode 与高级编排。  
这些能力通常涉及外部进程、外部服务或复杂的注册逻辑，因此默认开启 TEST_MODE 或可选依赖。

> 验证基准：`@earendil-works/pi-coding-agent@0.84.1`  
> 所有模式应与 `runtime/` 和 `templates/extensions/` 中的骨架保持一致。

---

## Pattern 1: Sub-agents

Sub-agent 的核心是：把任务委派给独立 `pi` 子进程，隔离上下文。

真实模式基于：

- `IsolationSandbox`（独立进程 / cwd / Pi home）
- `InstancePool`（并发上限 / 超时 / 队列）

```ts
import { createSubAgentCapability } from "@pi-agent-builder/runtime";

await createSubAgentCapability({
  testMode: false,
  maxParallel: 4,
}).activate({ pi, config: {} });
```

工具：`run_subagent({ agent, task })`。

能力边界：

- ✅ 单代理 / 并行 / 链式（规划中）；
- ✅ 独立进程与目录隔离；
- ✅ 超时、取消、输出截断；
- ❌ 跨子代理共享状态。

## Pattern 2: Skills（运行时发现/调用/创建）

生成物在工作过程中应能：

1. 发现可用 skill；
2. 读取并应用某个 skill；
3. 没有合适 skill 时创建新的 `SKILL.md`。

```ts
import { createSkillsCapability } from "@pi-agent-builder/runtime";

await createSkillsCapability({
  skillDirs: ["./.pi/skills", "~/.pi/agent/skills"],
  reloadAfterCreate: true,
}).activate({ pi, config: {} });
```

工具：

- `list_skills`
- `read_skill`
- `use_skill`
- `create_skill`

能力边界：

- ✅ 读取 skill 内容并在当前任务中应用；
- ✅ 创建新的 SKILL.md 到指定目录；
- ✅ 可选通过 reload 让 Pi 自动发现；
- ❌ 不做 skill 市场/远程下载/版本管理。

## Pattern 3: MCP Integration

MCP 接入的核心是：把 MCP server 暴露的工具转换为 Pi tools。

```ts
import { createMCPCapability } from "@pi-agent-builder/runtime";

await createMCPCapability({
  testMode: false,
  servers: [
    { name: "fs", command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem"] },
  ],
}).activate({ pi, config: {} });
```

能力边界：

- ✅ stdio / HTTP/SSE server（规划中）；
- ✅ 动态发现并注册工具；
- ✅ 调用 MCP 工具并返回结果；
- ❌ 暂不接 MCP resources / prompts；
- ❌ 无 schema 时的复杂参数映射。

## Pattern 4: Sandbox / 多实例隔离

Sandbox 的核心目标是：**多个子 agent 同时运行且互不影响**。

```ts
import { createIsolationSandbox } from "@pi-agent-builder/runtime";

const sandbox = createIsolationSandbox({
  maxParallel: 4,
  timeoutMs: 10 * 60 * 1000,
});

await sandbox.runAll(
  [
    { id: "a", cwd: "/tmp/a/workspace", piHome: "/tmp/a/.pi" },
    { id: "b", cwd: "/tmp/b/workspace", piHome: "/tmp/b/.pi" },
  ],
  async (instance) => {
    // 每个实例独立运行
  },
);
```

可选增强：OS 命令沙箱（`@anthropic-ai/sandbox-runtime`），限制单个子 agent 的 bash 文件系统/网络访问。

能力边界：

- ✅ 独立进程 / cwd / Pi home / env / logs；
- ✅ 并发上限与队列；
- ✅ 一个实例崩溃不影响其他实例；
- ❌ OS 命令沙箱只在特定平台生效。

## Pattern 5: Plan Mode

Plan Mode 的核心是：只读模式下禁用写工具，并限制 bash 命令。

```ts
import { registerPlanMode } from "templates/extensions/plan-mode";

registerPlanMode(pi, {
  allowedBashCommands: ["ls", "cat", "grep", "find", "pwd"],
  disabledTools: ["write", "edit"],
});
```

工具/命令：

- `/plan`：切换只读/执行模式；
- `/todos`：显示计划步骤进度；
- 自动解析 `Plan:` 编号步骤并跟踪 `[DONE:n]`。

能力边界：

- ✅ 只读模式限制；
- ✅ 状态切换；
- ✅ 步骤跟踪；
- ❌ 不自动执行计划步骤；
- ❌ 不跨会话持久化计划状态。

## Rules

- 涉及真实外部依赖时，默认提供 `testMode`；
- 所有子进程/网络调用必须有超时、并发限制和输出截断；
- 不支持平台（如 OS sandbox）必须优雅降级；
- 不要把 L5 模块默认注册进 L1-L3 agent，避免拖慢启动；
- MCP 工具注册建议使用动态注册，避免启动时连接所有 server；
- Skill 创建建议提供 reload 选项，但不要强制打断当前任务。

## Eval 建议

- Sub-agent：`testMode` 下验证工具返回固定结果；真实模式验证子进程隔离；
- Skills：验证发现 / 读取 / 创建 skill 的完整链路；
- MCP：使用本地 mock server 或直接验证工具注册；
- Sandbox：验证多实例并发、互不影响、并发上限；
- Plan mode：验证写工具被拦截、bash allowlist 生效、步骤解析。
