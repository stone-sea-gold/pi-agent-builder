# L5 — Advanced

L5 覆盖 sub-agents、MCP、sandbox、plan mode 与高级编排。  
这些能力通常涉及外部进程、外部服务或复杂的注册逻辑，因此默认开启 TEST_MODE 或可选依赖。

> 验证基准：`@earendil-works/pi-coding-agent@0.84.1`  
> 所有模式应与 `templates/extensions/` 中的骨架保持一致。

---

## Pattern 1: Sub-agents

Sub-agent 的核心是：把任务委派给独立 `pi` 子进程，隔离上下文。

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "@sinclair/typebox";

export interface SubAgentConfig {
  testMode?: boolean;
  agentsDir?: string;
  maxParallel?: number;
  maxOutputBytes?: number;
}

export default function registerSubAgent(
  pi: ExtensionAPI,
  config: SubAgentConfig,
) {
  pi.registerTool({
    name: "run_subagent",
    label: "Run Subagent",
    description: "Run a task in a separate agent context.",
    parameters: Type.Object({
      agent: Type.String({ description: "Agent name" }),
      task: Type.String({ description: "Task description" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      if (config.testMode) {
        return {
          content: [{
            type: "text",
            text: `[test-mode] ${params.agent} completed: ${params.task}`,
          }],
          details: { mode: "test" },
        };
      }

      // TODO: spawn a real `pi` subprocess with the selected agent definition.
      return {
        content: [{ type: "text", text: `Would run ${params.agent} on task: ${params.task}` }],
        details: undefined,
      };
    },
  });
}
```

## Pattern 2: MCP Integration

MCP 接入的核心是：把 MCP server 暴露的工具转换为 Pi tools。

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "@sinclair/typebox";

export interface MCPConfig {
  servers: Array<{ name: string; command?: string; url?: string; env?: Record<string, string> }>;
  testMode?: boolean;
}

export default function registerMCP(pi: ExtensionAPI, config: MCPConfig) {
  if (config.testMode) {
    pi.registerTool({
      name: "mcp_echo",
      label: "MCP Echo",
      description: "Test MCP tool in test mode.",
      parameters: Type.Object({ message: Type.String() }),
      async execute(_id, params) {
        return {
          content: [{ type: "text", text: `mcp-echo: ${params.message}` }],
          details: undefined,
        };
      },
    });
    return;
  }

  // TODO: connect to MCP client, discover tools, and register them dynamically.
  for (const server of config.servers) {
    console.log(`[mcp] configured server: ${server.name}`);
  }
}
```

## Pattern 3: Sandbox

Sandbox 的核心是：用 OS 级沙箱包装 bash 执行。

```ts
export interface SandboxConfig {
  enabled: boolean;
  network?: { allowedDomains: string[]; deniedDomains: string[] };
  filesystem?: { denyRead: string[]; allowWrite: string[]; denyWrite: string[] };
}

export function loadSandboxConfig(config: SandboxConfig): SandboxConfig {
  return {
    enabled: config.enabled ?? false,
    network: config.network ?? { allowedDomains: [], deniedDomains: [] },
    filesystem: config.filesystem ?? { denyRead: [], allowWrite: [], denyWrite: [] },
  };
}
```

完整实现可参考 Pi 官方示例 `sandbox/`，依赖 `@anthropic-ai/sandbox-runtime`。  
模板骨架会先提供配置加载和平台降级，真实沙箱按需接入。

## Pattern 4: Plan Mode

Plan Mode 的核心是：只读模式下禁用写工具，并限制 bash 命令。

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export interface PlanModeConfig {
  allowedBashCommands?: string[];
  disabledTools?: string[];
  commandName?: string;
}

export default function registerPlanMode(pi: ExtensionAPI, config: PlanModeConfig) {
  const disabled = new Set(config.disabledTools ?? ["write", "edit"]);
  const allowed = new Set(config.allowedBashCommands ?? ["ls", "cat", "grep", "find", "pwd"]);

  pi.registerCommand(config.commandName ?? "plan", {
    description: "Toggle read-only plan mode",
    handler: async (_args, ctx) => {
      // In a full implementation this toggles module state.
      ctx.ui.notify?.("Plan mode toggled (skeleton)", "info");
    },
  });

  pi.on("tool_call", async (event) => {
    if (disabled.has(event.toolName)) {
      return { block: true, reason: "Tool disabled in plan mode" };
    }
    if (event.toolName === "bash") {
      const command = String((event.input as Record<string, unknown>).command ?? "");
      const first = command.split(/\s+/)[0] ?? "";
      if (!allowed.has(first)) {
        return { block: true, reason: "Command not allowed in plan mode" };
      }
    }
    return undefined;
  });
}
```

## Rules

- 涉及真实外部依赖时，默认提供 `testMode`；
- 所有子进程/网络调用必须有超时、并发限制和输出截断；
- 不支持平台（如 sandbox）必须优雅降级；
- 不要把 L5 模块默认注册进 L1-L3 agent，避免拖慢启动；
- MCP 工具注册建议使用动态注册，避免启动时连接所有 server。

## Eval 建议

- Sub-agent：`testMode` 下验证工具返回固定结果；
- MCP：使用本地 mock server 或直接验证工具注册；
- Sandbox：验证配置加载与平台降级；
- Plan mode：验证写工具被拦截、bash allowlist 生效。
