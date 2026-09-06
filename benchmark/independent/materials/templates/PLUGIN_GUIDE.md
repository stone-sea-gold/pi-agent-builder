# 插件库按需接入指南

本文件指导生成 agent 时如何接入 `@pi-agent-builder/runtime` 插件库。

## 核心原则

> **只接入用户明确需要的能力，不要默认激活全部插件。**

插件库当前提供：

- `createMCPCapability`：MCP 工具接入
- `createSubAgentCapability`：Sub-agent 委派
- `IsolationManager` / `createLocalProcessBackend`：多 agent 隔离运行时（通常用于宿主侧，不放入单个生成 agent）

## 何时添加 runtime 依赖

只有以下情况才在生成 agent 的 `package.json` 中添加：

```json
{
  "dependencies": {
    "@pi-agent-builder/runtime": "file:../../runtime"
  }
}
```

- 用户明确要求 MCP 接入；
- 用户明确要求 Sub-agent；
- 用户明确要求使用插件库中的其他能力。

如果用户只需要普通工具/命令/UI，**不要添加该依赖**。

## 如何接入 MCP

在 `extensions/agent.ts` 中：

```ts
import { createMCPCapability } from "@pi-agent-builder/runtime";

export default async function (pi: ExtensionAPI) {
  await createMCPCapability({
    testMode: true,
    servers: [
      { name: "fs", command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem"] },
    ],
  }).activate({ pi, config: {} });
}
```

## 如何接入 Sub-agent

在 `extensions/agent.ts` 中：

```ts
import { createSubAgentCapability } from "@pi-agent-builder/runtime";

export default async function (pi: ExtensionAPI) {
  await createSubAgentCapability({
    testMode: true,
  }).activate({ pi, config: {} });
}
```

## 不要做什么

- 不要为了“预留扩展”而导入所有插件；
- 不要在没有用户需求时激活 MCP、Sub-agent、Sandbox；
- 不要把 `IsolationManager` 默认放进单个生成 agent，它是宿主侧多 agent 管理组件；
- 如果后续加入更多插件，同样遵循“按需 import、按需 activate”的原则。
