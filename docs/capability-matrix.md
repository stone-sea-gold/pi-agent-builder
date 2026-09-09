# 常见 Agent 功能能力矩阵

> 本文档由 `docs/capability-matrix/capabilities.yaml` 自动生成。

> 用途：内部工程路线图，跟踪每个常见 agent 功能的当前状态、Pi 底层支持、实现模块、优先级与验收标准。

## 总览

- 能力域：12
- 子能力：38

| 状态 | 数量 |
|---|---|
| ✅ 完成 | 4 |
| 🟡 部分完成 | 14 |
| 🧩 骨架 | 5 |
| ⬜ 未开始 | 0 |
| 🔜 规划中 | 15 |

## 能力详情

### 核心工具与命令

生成 agent 最基本的工具注册、多工具、命令与状态能力。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `command-basic` | **斜杠命令** | 注册用户可输入的斜杠命令。 | Pi 原生 | ✅ 完成 | `templates/extensions/agent.ts` | — | P0 | passing | - 能注册 /hello<br>- 能注册 /help |
| `tool-basic` | **基础工具注册** | 使用 registerTool + TypeBox schema 注册 LLM 可调用工具。 | Pi 原生 | ✅ 完成 | `templates/extensions/agent.ts` | — | P0 | passing | - 生成物能注册至少一个工具<br>- tsc 编译通过<br>- eval 用例通过 |
| `tool-multi` | **多工具注册** | 一个 agent 内注册多个工具，每个工具独立 schema。 | Pi 原生 | ✅ 完成 | `templates/extensions/tools.ts` | — | P0 | passing | - 能注册 2-5 个工具<br>- 各工具 schema 独立 |
| `tool-dynamic` | **动态工具注册** | 运行时按需注册/启用工具。 | Pi 官方示例 | 🔜 规划中 | `runtime/src/capabilities/mcp.ts` | — | P2 | none | - 支持运行时注册工具<br>- 支持按命令启用/禁用 |

### 状态管理

会话内状态、状态持久化与恢复。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `state-inmemory` | **会话内状态** | 在扩展闭包中保存状态。 | Pi 原生 | ✅ 完成 | `templates/extensions/tools.ts` | — | P0 | passing | - 有状态工具可共享状态<br>- 支持 reset |
| `state-persist` | **状态持久化** | 通过 session entry / details 持久化状态。 | Pi 官方示例 | 🔜 规划中 | — | — | P2 | none | - 会话恢复后状态可重建 |

### 交互 UI

面向用户的交互界面能力。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `ui-notify` | **UI 通知** | 使用 ctx.ui.notify 展示通知。 | Pi 原生 | 🟡 部分完成 | `references/capabilities/L3-interactive-ui.md` | — | P1 | none | - 生成物可调用 notify<br>- headless 下优雅降级 |
| `ui-select-confirm` | **选择与确认** | 使用 ctx.ui.select / confirm 获取用户输入。 | Pi 原生 | 🟡 部分完成 | `references/capabilities/L3-interactive-ui.md` | — | P1 | none | - 能弹出选择<br>- 能弹出确认<br>- headless 下不崩溃 |
| `ui-custom` | **自定义 UI** | 使用 ctx.ui.custom 构建复杂交互。 | Pi 官方示例 | 🔜 规划中 | — | — | P3 | none | - 能注册自定义组件<br>- 提供示例 |

### 安全与权限

权限门禁、危险命令拦截、敏感路径保护、审计。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `permission-gate` | **权限门禁** | 拦截危险 bash 命令，阻止或确认。 | Pi 官方示例 | 🟡 部分完成 | `templates/extensions/safety.ts` | — | P0 | defined | - 危险命令被 block<br>- 交互模式可确认<br>- headless 默认阻止 |
| `input-filter` | **输入输出过滤** | 对用户输入和工具结果脱敏/截断。 | Pi 官方示例 | 🟡 部分完成 | `templates/extensions/intercept.ts` | — | P1 | defined | - 密钥被脱敏<br>- 长输出被截断 |
| `tool-override` | **工具覆写** | 覆盖内置工具实现访问控制/审计。 | Pi 官方示例 | 🟡 部分完成 | `templates/extensions/overrides.ts` | — | P1 | defined | - 能覆写 read/bash<br>- 敏感路径被拦截 |
| `audit-log` | **审计日志** | 记录工具调用历史，便于审查。 | Pi 官方示例 | 🔜 规划中 | — | — | P2 | none | - 记录工具名/参数/时间<br>- 支持查询日志 |

### 上下文与指令

系统提示、上下文文件、prompt 模板。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `prompt-shaping` | **系统提示塑造** | 通过 tool label/description/promptSnippet/promptGuidelines 影响行为。 | Pi 原生 | 🟡 部分完成 | `references/capabilities/L1-core-tools.md` | — | P1 | none | - 生成物能配置 prompt 相关字段 |
| `context-files` | **上下文文件** | 加载项目上下文文件进入 system prompt。 | Pi 官方示例 | 🔜 规划中 | — | — | P2 | none | - 能扫描并加载上下文文件 |
| `prompt-templates` | **Prompt 模板** | 注册可展开的 prompt 模板。 | Pi 官方示例 | 🔜 规划中 | — | — | P3 | none | - 能注册模板<br>- 能展开使用 |

### Skill 体系

生成物在运行时发现、调用/应用并创建 skill 以满足用户需求。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `skill-create` | **运行时 skill 创建** | 当现有 skill 不满足需求时，创建新的 SKILL.md。 | 自研 | 🟡 部分完成 | `runtime/src/capabilities/skills.ts` | — | P1 | passing | - createSkill 能生成合法 SKILL.md<br>- 支持写入指定 skill 目录 |
| `skill-discover` | **运行时 skill 发现** | 扫描项目/用户 skill 目录，列出可用 skill。 | Pi 官方示例 | 🟡 部分完成 | `runtime/src/capabilities/skills.ts` | — | P1 | passing | - listSkills 能发现已有 skill<br>- 支持项目/用户级目录 |
| `skill-use` | **运行时 skill 调用/应用** | 读取指定 skill 的指令，并在当前任务中应用。 | Pi 官方示例 | 🟡 部分完成 | `runtime/src/capabilities/skills.ts` | — | P1 | passing | - read_skill 能读取内容<br>- use_skill 能把指令返回给模型 |

### MCP 接入

通过 MCP 协议连接外部工具。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `mcp-stdio` | **MCP stdio server** | 通过 stdio 连接本地 MCP server。 | 第三方/扩展 | 🧩 骨架 | `runtime/src/capabilities/mcp.ts` | @modelcontextprotocol/sdk | P0 | passing | - 能连接本地 stdio server<br>- 能调用 MCP 工具 |
| `mcp-dynamic-tools` | **MCP 动态工具发现** | 自动发现 MCP 工具并注册为 Pi tools。 | 第三方/扩展 | 🧩 骨架 | `runtime/src/capabilities/mcp.ts` | — | P1 | defined | - 能枚举 server 工具<br>- 能注册为 Pi tool |
| `mcp-http` | **MCP HTTP/SSE server** | 通过 HTTP/SSE 连接远程 MCP server。 | 第三方/扩展 | 🔜 规划中 | `runtime/src/capabilities/mcp.ts` | @modelcontextprotocol/sdk | P2 | none | - 能连接远程 server<br>- 有超时与错误处理 |

### Sub-agents

委派任务给隔离上下文的子代理。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `subagent-single` | **单子代理** | 把单个任务委派给一个子代理。 | Pi 官方示例 | 🧩 骨架 | `runtime/src/capabilities/subagent.ts` | — | P0 | passing | - testMode 返回固定结果<br>- 真实模式可 spawn pi 子进程 |
| `subagent-chain` | **链式子代理** | 按顺序执行多个子代理，前一步结果传给后一步。 | Pi 官方示例 | 🔜 规划中 | `runtime/src/capabilities/subagent.ts` | — | P1 | none | - 支持 {previous} 占位<br>- 失败时停止 |
| `subagent-parallel` | **并行子代理** | 同时运行多个子代理并汇总结果。 | Pi 官方示例 | 🔜 规划中 | `runtime/src/capabilities/subagent.ts` | — | P1 | none | - 支持并发上限<br>- 支持结果聚合 |
| `subagent-agents` | **子代理定义文件** | 通过 agents/*.md 定义角色、工具和模型。 | Pi 官方示例 | 🔜 规划中 | — | — | P2 | none | - 能加载 agents 目录<br>- 能指定工具/模型 |

### Sandbox / 多实例隔离

多个子 agent 并发运行时互不影响；可选叠加 OS 命令沙箱。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `sandbox-multi-isolation` | **多实例隔离沙箱** | 多个子 agent 并发运行，独立进程/目录/Pi home，互不影响。 | 自研 | 🟡 部分完成 | `runtime/src/capabilities/sandbox.ts` | — | P0 | passing | - InstancePool 遵守 maxParallel<br>- 每个实例独立 cwd / piHome / env / logs<br>- 一个实例退出不影响其他实例 |
| `sandbox-os` | **OS 命令沙箱（可选增强）** | 在隔离之上对单个子 agent 的 bash 做 OS 级限制。 | Pi 官方示例 | 🧩 骨架 | `templates/extensions/sandbox.ts` | @anthropic-ai/sandbox-runtime | P2 | none | - 支持 Linux/macOS<br>- 不支持平台优雅降级 |

### Plan Mode

只读规划、执行模式与步骤跟踪。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `plan-readonly` | **只读限制** | 只读模式下禁用写工具并限制 bash。 | Pi 官方示例 | 🟡 部分完成 | `templates/extensions/plan-mode.ts` | — | P1 | passing | - write/edit 被禁用<br>- bash allowlist 生效 |
| `plan-toggle` | **Plan Mode 开关** | 通过 /plan 切换只读模式。 | Pi 官方示例 | 🧩 骨架 | `templates/extensions/plan-mode.ts` | — | P1 | passing | - 能切换模式<br>- 状态在会话内保持 |
| `plan-steps` | **计划步骤跟踪** | 解析 Plan: 编号步骤并跟踪 [DONE:n]。 | Pi 官方示例 | 🔜 规划中 | — | — | P2 | none | - 能提取步骤<br>- 能显示进度 |

### 多 Agent 隔离

独立进程、独立工作目录、独立 Pi home。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `isolation-local` | **本地进程隔离** | 每个 agent 独立进程、独立 cwd、独立 Pi home。 | 自研 | 🟡 部分完成 | `runtime/src/isolation/backends/local-process.ts` | — | P0 | passing | - 能启动/停止子进程<br>- 能设置 PI_CODING_AGENT_DIR |
| `isolation-remote` | **远程/容器隔离** | 通过 SSH/容器/远程后端隔离 agent。 | 自研 | 🔜 规划中 | — | — | P3 | none | - 支持远程后端<br>- 支持容器后端 |

### 高级编排与可观测性

后台任务、日志、审计、自定义 Provider、事件总线等。

| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |
|---|---|---|---|---|---|---|---|---|---|
| `multi-host-adapters` | **多宿主 agent 适配** | Claude/Codex/Cursor/Copilot/通用 agent 均可接入。 | 自研 | 🟡 部分完成 | `adapters/` | — | P1 | none | - 有各 agent 适配文档<br>- 能按 PROTOCOL.md 执行 |
| `background-task` | **后台任务** | 支持长时间运行的后台进程与超时。 | 自研 | 🟡 部分完成 | `runtime/src/isolation/backends/local-process.ts` | — | P2 | none | - 有超时<br>- 有取消<br>- 有日志收集 |
| `observability` | **可观测性** | 日志、审计、输出截断、用量统计。 | Pi 官方示例 | 🔜 规划中 | — | — | P2 | none | - 记录调用日志<br>- 输出有截断 |
| `custom-provider` | **自定义模型 Provider** | 注册自定义模型提供商。 | Pi 官方示例 | 🔜 规划中 | — | — | P3 | none | - 能注册 provider<br>- 能切换模型 |
| `event-bus` | **扩展事件总线** | 扩展之间通过 pi.events 通信。 | Pi 官方示例 | 🔜 规划中 | — | — | P3 | none | - 支持扩展间消息<br>- 有示例 |
