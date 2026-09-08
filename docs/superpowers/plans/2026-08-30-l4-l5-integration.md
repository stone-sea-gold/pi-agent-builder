# L4-L5 功能接入详细计划

> 核心宗旨：**通用（Universal）、高性能（High Performance）、高准确度（High Accuracy）**
>
> 日期：2026-08-30  
> 状态：计划稿  
> 关联：`docs/superpowers/specs/2026-08-13-pi-agent-builder-design.md`、`任务进程.md`

---

## 1. 背景与目标

当前项目已经能稳定生成 L1-L3 的 Pi 扩展 agent，并有 benchmark 与独立答卷验证。  
L4-L5 目前仍是 `references/capabilities/` 中的 stub/指针，需要升级为可生成、可验证、可组合的真实能力。

本计划的目标是：

1. 让元 agent 能按用户需求生成包含 L4-L5 能力的定制化 agent；
2. 保证这些能力模块在 **不同宿主 agent** 中都能被理解和组装；
3. 保证生成物 **启动快、资源占用可控、不因高级功能拖慢基础体验**；
4. 保证每个模块都有 **可复现的编译/eval 验证**，并纳入 benchmark。

---

## 2. 核心原则

### 2.1 通用（Universal）

- 核心协议与模块说明必须是 **Agent 无关的 Markdown/TypeScript**；
- 不把逻辑绑定到 Claude Code 专属 skill 机制；
- `SKILL.md` 只作为 Claude Code 的一种适配形态；
- 同时提供 `PROTOCOL.md` / `AGENTS.md` / 多 agent 适配器；
- 模块一律采用“配置驱动”，同一骨架可适配不同用户场景。

### 2.2 高性能（High Performance）

- 默认不加载 L4/L5 模块，只有需求涉及才生成；
- 模块采用惰性初始化和按需注册；
- 外部依赖放入 `optionalDependencies`，不强制安装；
- 所有子进程/网络/MCP 调用有超时、并发上限、输出截断；
- 避免在 `session_start` 等热路径中做重量级初始化。

### 2.3 高准确度（High Accuracy）

- 每个模块都有明确 eval 用例；
- benchmark 覆盖“单模块”和“多模块组合”；
- 所有代码骨架必须过 `tsc --noEmit`；
- 参考库锚定 Pi 版本，API 漂移时通过编译率下降暴露；
- 对 LLM 强相关能力（如 sub-agent）使用 mock/测试模式验证“机制正确”，不依赖真实模型费用。

---

## 3. 目标架构

### 3.1 仓库级：Agent 无关核心 + 多端适配

```text
pi-agent-builder/
├── PROTOCOL.md                  # Agent 无关核心协议
├── AGENTS.md                    # 通用入口，指向 PROTOCOL.md
├── SKILL.md                     # Claude Code 适配层（保留）
├── adapters/
│   ├── claude.md
│   ├── codex.md
│   ├── copilot.md
│   ├── cursor.md
│   └── generic.md
├── references/
│   ├── pi-extension-api.md
│   └── capabilities/
│       ├── L1-core-tools.md
│       ├── L2-commands-state.md
│       ├── L3-interactive-ui.md
│       ├── L4-events-interception.md   # 升级为完整模式库
│       └── L5-advanced.md              # 升级为完整模式库
├── templates/
│   └── extensions/
│       ├── agent.ts
│       ├── tools.ts
│       ├── safety.ts            # L4
│       ├── overrides.ts         # L4
│       ├── events.ts            # L4
│       ├── subagents/           # L5
│       ├── mcp.ts               # L5
│       ├── sandbox.ts           # L5
│       └── plan-mode.ts         # L5
├── benchmark/
│   ├── tasks/                   # 增加 L4/L5 任务
│   └── outputs/                 # 对应生成物
└── docs/
    └── superpowers/
        └── plans/
            └── 2026-08-30-l4-l5-integration.md
```

### 3.2 生成物级：纯逻辑与注册层分离

```text
<generated-agent>/
├── extensions/
│   ├── tools.ts                 # 纯工具逻辑（已有）
│   ├── agent.ts                 # 主入口，装配模块
│   ├── safety-core.ts           # L4 纯逻辑
│   ├── safety.ts                # L4 Pi 适配层
│   ├── subagent-core.ts         # L5 纯逻辑
│   ├── subagent.ts              # L5 Pi 适配层
│   └── ...
└── eval/
    ├── cases.json
    └── run-eval.ts
```

---

## 4. 模块接口规范

所有 L4/L5 模块统一采用以下形态，保证可组合、可测试、可替换。

```ts
// types.ts
export interface AgentModule {
  name: string;
  register(pi: ExtensionAPI, config?: unknown): void;
  reset?(): void;
}
```

示例：

```ts
// safety.ts
export function registerPermissionGate(
  pi: ExtensionAPI,
  config: PermissionGateConfig,
): void {
  pi.on("tool_call", async (event, ctx) => {
    if (!isDangerous(event, config)) return;
    if (!ctx.hasUI) {
      return { block: true, reason: config.blockReason ?? "Blocked" };
    }
    const ok = await ctx.ui.confirm("Allow?", "Allow this command?");
    if (!ok) return { block: true, reason: "Blocked by user" };
  });
}
```

模块规范：

1. 纯逻辑文件不 import Pi；
2. Pi 适配层只做注册和参数转换；
3. 所有用户可调项通过 config 传入；
4. 所有 UI 操作必须判断 `ctx.hasUI`；
5. 所有异步操作提供超时和取消信号；
6. 模块可单独运行 eval，不依赖真实外部服务。

---

## 5. L4 模块详细设计

### 5.1 Events / Lifecycle Hub

**用途**：统一管理生命周期事件，避免多个模块零散 `pi.on`。

**配置**：

```ts
interface LifecycleConfig {
  onSessionStart?: () => void | Promise<void>;
  onToolCall?: ToolCallHandler;
  onBeforeAgentStart?: BeforeAgentStartHandler;
}
```

**文件**：

- `events-core.ts`：事件处理逻辑；
- `events.ts`：注册 `pi.on(...)`。

**Eval**：

- 模拟 `tool_call` 事件，确认 handler 被调用；
- 模拟 `session_start`，确认状态被重置。

### 5.2 Permission Gate

**用途**：拦截危险 bash / 敏感操作。

**配置**：

```ts
interface PermissionGateConfig {
  blockPatterns: RegExp[];
  confirmPatterns: RegExp[];
  blockReason?: string;
  allowInHeadless?: boolean; // 默认 false
}
```

**文件**：

- `safety-core.ts`：`isBlocked` / `isDangerous` 纯函数；
- `safety.ts`：注册 `tool_call` 拦截。

**Eval**：

- `rm -rf /tmp/x` 被 block；
- `git push` 在交互模式要求确认；
- headless 模式下危险命令直接 block；
- 非危险命令放行。

### 5.3 Tool Override

**用途**：用同名工具覆盖内置 `read` / `bash` / `edit` / `write`，实现审计、访问控制、远程路由。

**配置**：

```ts
interface ToolOverrideConfig {
  overrides: Array<{
    toolName: string;
    label?: string;
    description?: string;
    before?: (params: unknown, ctx: ExtensionContext) => Promise<unknown>;
    after?: (result: unknown) => Promise<unknown>;
  }>;
}
```

**文件**：

- `overrides-core.ts`：路径检查、日志、参数转换；
- `overrides.ts`：`pi.registerTool({ ...originalTool, ... })`。

**Eval**：

- 覆盖 `read` 后，读取 `.env` 被阻止；
- 覆盖 `bash` 后，所有命令被记录；
- 保留原工具能力。

### 5.4 Input / Output Interception

**用途**：修改用户输入、工具参数或工具结果。

**配置**：

```ts
interface InterceptionConfig {
  onInput?: (text: string) => string;
  onToolResult?: (result: ToolResult) => ToolResult;
  onToolCall?: (event: ToolCallEvent) => ToolCallEvent | undefined;
}
```

**文件**：

- `intercept-core.ts`：纯转换函数；
- `intercept.ts`：注册 `input` / `tool_call` / `tool_result` 事件。

**Eval**：

- 输入文本被自动格式化；
- 工具结果被脱敏；
- 特定工具参数被改写。

---

## 6. L5 模块详细设计

### 6.1 Sub-agents

**用途**：把任务委派给独立 `pi` 子进程，隔离上下文，支持单代理、并行、链式。

**配置**：

```ts
interface SubAgentConfig {
  agentsDir?: string;          // 默认 ~/.pi/agent/agents
  maxParallel?: number;        // 默认 4
  maxOutputBytes?: number;     // 默认 50KB
  timeoutMs?: number;          // 默认 10 分钟
  confirmProjectAgents?: boolean;
}
```

**文件**：

```text
extensions/subagents/
├── index.ts
├── agents.ts
├── agents/
│   ├── scout.md
│   ├── planner.md
│   ├── reviewer.md
│   └── worker.md
└── prompts/
    ├── implement.md
    ├── scout-and-plan.md
    └── implement-and-review.md
```

**Eval（测试模式）**：

- 设置 `PI_AGENT_BUILDER_TEST_MODE=1`，让 `run_subagent` 返回固定 mock 结果；
- 验证参数解析、并行数量限制、结果聚合；
- 不发起真实 LLM 调用。

### 6.2 MCP Integration

**用途**：让 agent 通过 MCP 调用外部工具。

**配置**：

```ts
interface MCPConfig {
  servers: Array<{
    name: string;
    command?: string;
    url?: string;
    env?: Record<string, string>;
  }>;
  toolPrefix?: string;
  timeoutMs?: number;
}
```

**文件**：

- `mcp-core.ts`：MCP client 生命周期、工具列表发现；
- `mcp.ts`：把 MCP 工具注册为 Pi tools。

**Eval**：

- 使用本地 mock MCP server；
- 验证工具发现、参数 schema 转换、调用结果返回；
- 不依赖公网服务。

### 6.3 Sandbox

**用途**：对 bash 做 OS 级沙箱限制。

**配置**：

```ts
interface SandboxConfig {
  enabled: boolean;
  network?: { allowedDomains: string[]; deniedDomains: string[] };
  filesystem?: { denyRead: string[]; allowWrite: string[]; denyWrite: string[] };
}
```

**文件**：

- `sandbox.ts`：基于 `@anthropic-ai/sandbox-runtime`；
- `sandbox.json`：默认配置。

**Eval**：

- 配置加载正确；
- 沙箱包装函数被调用；
- 不支持平台时优雅降级；
- 依赖缺失时给出明确错误，而不是崩溃。

### 6.4 Plan Mode

**用途**：只读规划模式，禁用写工具，限制 bash，跟踪计划执行。

**配置**：

```ts
interface PlanModeConfig {
  allowedBashCommands?: string[];
  disabledTools?: string[];
  commandName?: string; // 默认 /plan
}
```

**文件**：

- `plan-mode.ts`；
- `plan-mode-utils.ts`。

**Eval**：

- `/plan` 开启后 `write` / `edit` 被禁用；
- 危险 bash 被 allowlist 过滤；
- `[DONE:n]` 步进标记被正确解析。

### 6.5 Advanced Orchestration

**用途**：组合 sub-agents / plan mode / permissions，形成 plan → execute → review 等高级流程。

**配置**：

```ts
interface OrchestrationConfig {
  workflows: Array<{
    name: string;
    steps: Array<{ agent: string; prompt: string }>;
  }>;
}
```

**文件**：

- `orchestration-core.ts`：流程状态机；
- `orchestration.ts`：注册 `/implement`、`/review` 等命令。

**Eval**：

- 按顺序调用 mock sub-agents；
- 某一环节失败时停止；
- 支持 `{previous}` 占位符替换。

---

## 7. 通用性设计

### 7.1 Agent 中立协议

- 新建 `PROTOCOL.md`，内容从 `SKILL.md` 抽取，不包含 Claude Code 特定 frontmatter；
- 新建 `AGENTS.md`，指向 `PROTOCOL.md` 和 `references/`；
- `SKILL.md` 改为适配器，只保留 Claude Code 需要的最小壳。

### 7.2 多 Agent 适配器

```text
adapters/
├── claude.md     # 直接引用 SKILL.md / PROTOCOL.md
├── codex.md      # 告诉 Codex 读取 PROTOCOL.md
├── copilot.md    # 适合 GitHub Copilot 的指令入口
├── cursor.md     # 适合 Cursor Rules 的入口
└── generic.md    # 一段可直接粘贴的通用协议摘要
```

### 7.3 配置 Schema 化

- 每个模块提供 TypeBox schema 作为 config 类型；
- 生成时元 agent 根据用户需求填充 config；
- 同一模块在不同 agent 中行为一致。

---

## 8. 高性能设计

| 设计点 | 策略 |
|---|---|
| 启动性能 | 默认不注册 L4/L5 模块；只有 config 存在才注册 |
| 依赖体积 | MCP / Sandbox / Sub-agent 依赖放入 `optionalDependencies` |
| 惰性加载 | 使用动态 `import()` 加载 MCP client、sandbox runtime |
| 子进程 | 设置 `timeoutMs`、`maxParallel`、`maxOutputBytes` |
| 事件监听 | 每个模块只挂自己需要的事件，不在无关事件上空转 |
| 热路径 | `session_start` / `tool_call` handler 保持轻量，不做磁盘扫描/网络请求 |
| 输出控制 | 长输出统一截断，避免上下文爆炸 |
| 错误处理 | 所有外部调用失败时返回明确错误，不让 agent 挂起 |

---

## 9. 高准确度设计

### 9.1 三层验证

1. **编译验证**：所有生成物必须过 `tsc --noEmit`；
2. **Eval 验证**：每个模块有独立 `cases.json`，可离线跑；
3. **Benchmark 验证**：新增 L4/L5 任务，纳入 `compileRate` / `evalRate`。

### 9.2 测试模式

- L5 中涉及真实 LLM / 外部服务的模块提供 `TEST_MODE`；
- 测试模式下返回 mock 数据，确保 CI 可稳定运行；
- 真实模式通过环境变量或 config 开启。

### 9.3 组合测试

新增组合 benchmark 任务：

```text
L1-only
L1 + L4
L1 + L5
L1 + L4 + L5
```

每个组合都验证：

- 编译通过；
- 模块之间无事件冲突；
- 启动时间不显著劣化；
- eval 全部通过。

### 9.4 独立答卷复测

在 L4/L5 完成初版后，复用现有独立答卷流程：

- 只提供 `PROTOCOL.md` + `references/` + `templates/` + 单任务；
- 让隔离子代理独立生成；
- 要求 compileRate=1.0、evalRate=1.0。

---

## 10. 实施阶段

### Phase 0：Agent 中立化改造

**交付物**：

- `PROTOCOL.md`
- `AGENTS.md`
- `adapters/` 基础版本
- 更新 README 安装说明

**验收**：

- 不依赖 Claude Code 也能按 `PROTOCOL.md` 执行；
- Claude Code 仍可通过 `SKILL.md` 使用。

### Phase 1：模块契约与骨架规范

**交付物**：

- `AgentModule` / config 类型定义；
- 模块目录规范；
- 参考库统一模板。

**验收**：

- 新模块能按统一接口接入 `agent.ts`；
- 文档评审通过。

### Phase 2：L4 能力落地

**交付物**：

- `L4-events-interception.md` 升级完成；
- `safety.ts` / `overrides.ts` / `events.ts` 模板；
- L4 eval + benchmark 任务。

**验收**：

- L4 单模块 benchmark 100% 通过；
- L1 + L4 组合通过。

### Phase 3：L5 能力落地

**交付物**：

- `L5-advanced.md` 升级完成；
- `subagents/`、`mcp.ts`、`sandbox.ts`、`plan-mode.ts` 模板；
- L5 eval + benchmark 任务。

**验收**：

- L5 单模块 benchmark 100% 通过；
- L1 + L5、L1 + L4 + L5 组合通过。

### Phase 4：性能与准确度优化

**交付物**：

- 性能测试脚本；
- 启动时间基线；
- 超时/并发/截断参数默认值；
- 组合测试报告。

**验收**：

- 高级模块开启后启动时间增加不超过阈值（例如 < 200ms）；
- 所有外部调用有超时；
- 所有长输出有截断。

### Phase 5：独立验证与文档

**交付物**：

- 更新 `任务进程.md`；
- 更新 README Benchmark 结果；
- 新增 `benchmark/independent/` L4/L5 独立答卷；
- 最终设计文档补充。

**验收**：

- 独立答卷 compileRate=1.0、evalRate=1.0；
- 文档与代码一致。

---

## 11. 新增 Benchmark 任务建议

```text
benchmark/tasks/
├── permission-gate-agent.md     # L4：危险命令拦截
├── tool-override-agent.md       # L4：内置工具覆写
├── input-guard-agent.md         # L4：输入/输出脱敏
├── subagent-agent.md            # L5：子代理委派（TEST_MODE）
├── mcp-agent.md                 # L5：MCP 工具接入（mock server）
├── sandbox-agent.md             # L5：沙箱配置与降级
├── plan-mode-agent.md           # L5：只读规划模式
└── combo-agent.md               # L4+L5 组合
```

每个任务都应包含：

- 需求描述；
- 能力层标注；
- 成功标准（eval）；
- 是否允许真实外部依赖（默认不允许）。

---

## 12. 风险与缓解

| 风险 | 缓解 |
|---|---|
| Pi API 漂移 | 锁定版本、compileRate 守护、参考库注明验证版本 |
| MCP 生态复杂 | 先做 mock server 测试，再支持真实 server |
| Sandbox 平台依赖 | macOS/Linux 才启用，其他平台优雅降级 |
| Sub-agent 成本高 | 默认 TEST_MODE，真实模式需显式开启 |
| 模块组合冲突 | 统一事件注册、组合 benchmark、注册前查重 |
| 上下文膨胀 | 所有模块输出截断、按需加载、参考库渐进披露 |
| 不同 agent 行为不一致 | 核心协议 Agent 中立化 + 多适配器 + 独立答卷 |

---

## 13. 最终验收标准

1. **通用**：
   - 至少能在 Claude Code、Codex、一个通用 agent 中按文档完成生成；
   - 核心协议不依赖 Claude Code 专属字段。

2. **高性能**：
   - 不启用 L4/L5 时生成物与当前 L1-L3 性能持平；
   - 启用高级模块后有明确超时、并发、输出上限；
   - 启动时间增加在可接受范围内。

3. **高准确度**：
   - L4/L5 新任务 compileRate=1.0；
   - L4/L5 新任务 evalRate=1.0；
   - 组合任务全部通过；
   - 独立答卷复测通过。
