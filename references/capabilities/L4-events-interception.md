# L4 — Events & Interception

L4 覆盖事件订阅、权限门禁、工具覆写、输入输出拦截。  
这些能力通过 `pi.on(...)` 和同名 `registerTool(...)` 实现。

> 验证基准：`@earendil-works/pi-coding-agent@0.84.1`  
> 所有模式应与 `templates/extensions/` 中的骨架保持一致。

---

## Pattern 1: 生命周期事件订阅

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  pi.on("session_start", async (_event, ctx) => {
    // 每次新会话开始时重置状态
    ctx.ui.notify?.("Session started", "info");
  });

  pi.on("before_agent_start", async (event) => {
    // 高级场景可修改 systemPrompt
    return {
      systemPrompt: `${event.systemPrompt}\n\nBe concise.`,
    };
  });
}
```

## Pattern 2: 权限门禁（Permission Gate）

拦截 `tool_call`，对危险命令进行阻止或确认。

```ts
import type { ExtensionAPI, ToolCallEvent } from "@earendil-works/pi-coding-agent";

export interface PermissionGateConfig {
  blockPatterns: RegExp[];
  confirmPatterns: RegExp[];
  blockReason?: string;
}

export function isBlockedCommand(
  event: ToolCallEvent,
  config: PermissionGateConfig,
): boolean {
  if (event.toolName !== "bash") return false;
  const command = String(event.input.command ?? "");
  return config.blockPatterns.some((re) => re.test(command));
}

export function needsConfirmation(
  event: ToolCallEvent,
  config: PermissionGateConfig,
): boolean {
  if (event.toolName !== "bash") return false;
  const command = String(event.input.command ?? "");
  return config.confirmPatterns.some((re) => re.test(command));
}

export default function registerPermissionGate(
  pi: ExtensionAPI,
  config: PermissionGateConfig,
) {
  pi.on("tool_call", async (event, ctx) => {
    if (isBlockedCommand(event, config)) {
      return { block: true, reason: config.blockReason ?? "Blocked by permission gate" };
    }

    if (needsConfirmation(event, config)) {
      if (!ctx.hasUI) {
        return { block: true, reason: "Command requires confirmation but UI is unavailable" };
      }
      const ok = await ctx.ui.confirm("Allow command?", String(event.input.command ?? ""));
      if (!ok) return { block: true, reason: "Blocked by user" };
    }

    return undefined;
  });
}
```

## Pattern 3: 工具覆写（Tool Override）

通过注册同名工具覆盖内置工具，实现审计、访问控制、远程路由。

```ts
import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function registerReadOverride(pi: ExtensionAPI) {
  pi.registerTool({
    name: "read", // 同名覆盖内置 read
    label: "read (guarded)",
    description: "Read a file, blocking sensitive paths.",
    parameters: Type.Object({
      path: Type.String({ description: "Path to read" }),
    }),
    async execute(_id, params, _signal, _onUpdate, ctx) {
      const absolute = new URL(params.path, `file://${ctx.cwd}/`).pathname;
      if (params.path.includes(".env") || absolute.includes("/.ssh/")) {
        return {
          content: [{ type: "text", text: "Access denied: sensitive path" }],
          details: { blocked: true },
        };
      }
      // 这里应调用原始工具或实现等价读取逻辑
      return {
        content: [{ type: "text", text: `Would read ${params.path}` }],
        details: undefined,
      };
    },
  });
}
```

## Pattern 4: 输入 / 输出拦截

通过 `input`、`tool_call`、`tool_result` 事件修改数据流。

```ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function registerInterception(pi: ExtensionAPI) {
  pi.on("input", async (event) => {
    // 对用户输入做脱敏/格式化
    return {
      text: event.text.replace(/(sk-[A-Za-z0-9]+)/g, "sk-***"),
    };
  });

  pi.on("tool_result", async (event) => {
    // 对工具结果做截断或脱敏
    return event;
  });
}
```

## Rules

- 所有 handler 必须尽量轻量，不要在热路径做重 IO；
- 所有 UI 操作必须判断 `ctx.hasUI`；
- 工具覆写必须保留原工具的可用性，最好先获取原工具定义再包装；
- 事件 handler 返回 `undefined` 表示“放行/不修改”；
- 权限门禁在 headless 环境下应默认阻止危险操作，而不是失败。

## Eval 建议

- 纯函数（如 `isBlockedCommand`）直接单测；
- 事件拦截可通过导出 handler 后 mock 调用测试；
- 工具覆写可注册到临时 Pi 实例或直接测试核心逻辑函数。
