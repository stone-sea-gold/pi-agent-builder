# Pi Agent Builder — 四能力收敛设计

> 日期：2026-09-09  
> 状态：待用户评审  
> 基线：`@earendil-works/pi-coding-agent@0.84.1`  
> 关联文档：
> - `docs/superpowers/specs/2026-08-13-pi-agent-builder-design.md`
> - `docs/superpowers/plans/2026-09-09-runtime-host-generator-library.md`
> - `docs/superpowers/plans/2026-08-30-l4-l5-integration.md`

---

## 1. 背景

当前项目已经能稳定生成 L1-L3 的 Pi 扩展，并具备 benchmark、模板、参考库和 runtime 雏形。但在继续扩展 L4/L5 时，出现了几个结构性问题：

1. **runtime 双轨制**：同时存在“旧插件形态”和“新 generator 形态”，文档、模板、能力矩阵互相矛盾。
2. **生成物依赖不清晰**：旧文档允许生成物 import `@pi-agent-builder/runtime`，与“自包含生成物”目标冲突。
3. **安装分发断裂**：按标准安装方式，runtime 不会随 skill 一起复制，宿主 agent 无法使用 generator。
4. **benchmark 分数虚高**：当前 benchmark 只扫描已有 outputs，L4/L5 样例的 eval 只测试 `echo`，不能证明高级能力可用。
5. **能力范围膨胀**：L4/L5 同时涉及沙箱、MCP、Skills、Subagent、Plan Mode、多实例隔离等，超出“快速跑通”的目标。

本设计把项目收敛为**四个目标能力**，并明确删除沙箱化能力、保留 L4 现状但不纳入本次范围。

---

## 2. 目标与非目标

### 2.1 目标

构建完成后，子 agent 自身带有以下四个能力：

1. **MCP**：连接本地 stdio MCP server 和远程 HTTP/SSE MCP server，发现并调用 MCP 工具。
2. **Skill**：使用 Pi 原生 Skills 系统，用户把 skill 放入生成物 `./skills/` 后，Pi 自动发现并暴露 `/skill:<name>`。
3. **Plan Mode**：基于 Pi 官方 plan-mode 示例的精简版，提供只读规划、bash allowlist、计划步骤提取和 `[DONE:n]` 跟踪。
4. **Subagent**：基于 Pi 官方 subagent 示例的单任务版，读取生成物 `./agents/*.md`，启动独立 `pi` 子进程委派任务。

同时满足：

- 生成物运行期**不依赖宿主 agent 进程**；
- 生成物运行期**不依赖 `@pi-agent-builder/runtime`**；
- runtime 只作为宿主侧 generator、快照工具和 Subagent 内部基础设施；
- 生成物统一使用 Pi 自带 `typebox`；
- Pi 基线固定 0.84.1；
- 优先参考、裁剪或复用 Pi 官方示例，不从零发明同类能力。

### 2.2 非目标 / 明确不做

本次不做以下内容，全部记录到 `docs/未实现功能.md`：

- OS 级沙箱、`@anthropic-ai/sandbox-runtime`、sandbox generator、sandbox 模板、sandbox API；
- MCP 生产级能力：OAuth、动态认证、resources、prompts、图片/资源/结构化内容、复杂 JSON Schema → TypeBox 转换、自动重连、健康检查、限流；
- Subagent parallel、chain、完整官方示例的 TUI/usage/streaming/`agentScope`/项目 trust 确认；
- Plan Mode 的 `--plan` flag、`Ctrl+Alt+P`、状态栏、widget、会话恢复持久化、`before_agent_start` 上下文注入、交互式“执行/细化计划”；
- 全局 skill 目录、全局 agent 目录、skill 自动导入、远程 skill 下载；
- runtime 版本守卫（G2）；
- L4 权限门禁、工具覆写、输入输出拦截的本次重构（保留现状，不纳入本次验收）。

---

## 3. 核心决策记录

| 编号 | 决策 | 结论 |
|---|---|---|
| A | runtime 最终定位 | 宿主侧 generator / 构建工具；生成物自包含，不 import runtime |
| Scope | 能力范围 | 只保留 MCP、Skill、Plan Mode、Subagent |
| Sandbox | 沙箱化能力 | 删除 OS 沙箱、sandbox generator、模板、API、能力矩阵条目 |
| Subagent Infra | 进程隔离/多并发 | 保留 `InstancePool` + `local-process`，改名为 Subagent 内部基础设施，不再对外叫沙箱 |
| Distribution | 安装分发 | 最终自包含代码固化到 `templates/generated/`；runtime 只做开发/测试/快照 |
| MCP | MCP 范围 | MCP-lite：本地 stdio + 远程 HTTP/SSE、文本结果、`Type.Any`、静态 headers/env、超时、截断 |
| Skill | Skill 方案 | SK-Native：使用 Pi 原生 Skills，不实现自定义 skill 工具 |
| Subagent | Subagent 范围 | SA2-official-lite：single 模式 + `./agents/*.md` + 官方 JSON 事件流 |
| Plan Mode | Plan Mode 范围 | PM-Official-lite：官方 `utils.ts` 逻辑 + 精简 adapter |
| Pi 基线 | 版本 | `@earendil-works/pi-coding-agent@0.84.1` |
| TypeBox | 依赖 | DEP1：生成物统一使用 Pi 自带 `typebox` |
| 兼容性 | 版本守卫 | G2：暂不做运行时版本检查，只写文档 |
| MCP 配置 | 配置方式 | MC1：根目录 `mcp.json` + `mcp.example.json` + `${ENV_VAR}` |
| Agent 定义 | 位置 | SA-A：生成物内 `./agents/*.md`，不扫描全局 |
| 验证 | 验证方式 | BV3：真实 Pi 进程 + 真实 MCP server + 真实 DeepSeek 模型调用 |
| 未实现功能 | 文档 | `docs/未实现功能.md`，加入 `.gitignore` |
| L4 | 处理 | K1：保留现状，不纳入本次范围 |
| 旧代码 | 处理 | R1：删除旧插件形态代码 |

---

## 4. 目标架构

### 4.1 构建期

```text
用户 / 宿主 Agent（Claude Code / Codex / DSH）
        │
        │ 读取 PROTOCOL.md / AGENTS.md / SKILL.md
        │ 读取 references/
        │ 读取 templates/project/ 与 templates/generated/
        ▼
宿主 Agent 按需拼装生成物
        │
        ├── 复制 templates/project/ 基础骨架
        ├── 复制 templates/generated/<capability>/ 对应能力代码
        ├── 更新 package.json / agent.ts / USER_MANUAL.md / eval/
        └── 运行 tsc / eval / check:manual
        ▼
生成物：普通 Pi 扩展项目
```

### 4.2 运行期

```text
生成物
  ├── extensions/agent.ts
  ├── extensions/mcp.ts
  ├── extensions/subagent.ts
  ├── extensions/plan-mode.ts
  ├── skills/
  ├── agents/
  ├── mcp.json
  └── package.json
        │
        │ pi install . && pi
        ▼
Pi 0.84.1 独立运行
  ├── 原生 Skills 自动发现
  ├── MCP 扩展动态注册工具
  ├── Subagent 扩展启动独立 pi 子进程
  └── Plan Mode 扩展拦截工具调用
```

运行期不启动宿主 agent，不加载 runtime。

### 4.3 更新期

用户需要修改生成物时：

1. 回到宿主 agent；
2. 宿主 agent 读取现有生成物；
3. 选择对应 `templates/generated/<capability>/` 重新拼装；
4. 只更新受影响文件；
5. 同步更新 `USER_MANUAL.md` 和 `eval/`；
6. 重新运行验证。

本设计不要求生成物运行期具备自动更新能力。

### 4.4 runtime 定位

runtime 保留以下职责：

- `GeneratorRegistry`、`writeGeneratedFiles`、`applyPartialUpdate`；
- 四个能力的 generator；
- Subagent 内部参考实现；
- 快照生成与一致性测试；
- 宿主侧测试工具。

runtime 不再提供：

- `PluginRegistry`；
- `createMCPCapability`；
- `createSubAgentCapability`；
- `createSkillsCapability`；
- `IsolationSandbox` 对外 API；
- 任何沙箱化能力。

### 4.5 官方优先原则

新增项目级约束：

> 如果 Pi 官方包、官方文档或官方示例已经提供同类能力，优先参考、裁剪或复用官方实现；不要从零随意发明协议或 API。

落地位置：

- `AGENTS.md` 通用守则；
- `PROTOCOL.md` 通用守则；
- 每个能力的设计说明；
- 代码注释中标注参考来源。

---

## 5. 目录结构

### 5.1 仓库目标结构

```text
pi-agent-builder/
├── PROTOCOL.md
├── AGENTS.md
├── SKILL.md
├── README.md
├── adapters/
├── references/
│   ├── pi-extension-api.md
│   └── capabilities/
│       ├── L1-core-tools.md
│       ├── L2-commands-state.md
│       ├── L3-interactive-ui.md
│       ├── L4-events-interception.md
│       └── L5-advanced.md
├── templates/
│   ├── project/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── extensions/agent.ts
│   │   ├── extensions/tools.ts
│   │   ├── eval/
│   │   ├── scripts/check-manual.mjs
│   │   ├── USER_MANUAL.md
│   │   └── README.md
│   ├── generated/
│   │   ├── mcp/
│   │   ├── skills/
│   │   ├── subagent/
│   │   └── plan-mode/
│   └── GENERATOR_GUIDE.md
├── runtime/
│   ├── src/
│   │   ├── generator/
│   │   ├── generators/
│   │   ├── subagent/
│   │   └── index.ts
│   └── tests/
├── scripts/
│   ├── generate-templates.ts
│   └── install-skill.mjs
├── benchmark/
│   ├── tasks/
│   ├── outputs/
│   ├── e2e/
│   └── run-benchmark.ts
├── docs/
│   ├── capability-matrix.md
│   ├── 未实现功能.md          # .gitignore
│   └── superpowers/
│       ├── specs/
│       └── plans/
└── package.json
```

### 5.2 生成物目标结构

```text
<generated-agent>/
├── package.json
├── tsconfig.json
├── extensions/
│   ├── agent.ts
│   ├── tools.ts
│   ├── mcp.ts              # 启用 MCP 时
│   ├── mcp-core.ts         # 启用 MCP 时
│   ├── subagent.ts         # 启用 Subagent 时
│   ├── subagent-core.ts    # 启用 Subagent 时
│   ├── plan-mode.ts        # 启用 Plan Mode 时
│   └── plan-mode-core.ts   # 启用 Plan Mode 时
├── skills/                 # 启用 Skill 时
│   ├── README.md
│   └── _example/SKILL.md
├── agents/                 # 启用 Subagent 时
│   ├── README.md
│   └── _example.md
├── mcp.json                # 启用 MCP 时
├── mcp.example.json        # 启用 MCP 时
├── eval/
│   ├── cases.json
│   └── run-eval.ts
├── scripts/
│   └── check-manual.mjs
├── USER_MANUAL.md
└── README.md
```

### 5.3 删除清单

从 runtime 删除：

```text
runtime/src/registry.ts
runtime/src/types.ts
runtime/src/capabilities/mcp.ts
runtime/src/capabilities/subagent.ts
runtime/src/capabilities/skills.ts
runtime/src/capabilities/skills-core.ts
runtime/src/capabilities/sandbox.ts
runtime/tests/capabilities.test.ts
runtime/tests/skills.test.ts
runtime/tests/sandbox.test.ts
```

从 templates 删除：

```text
templates/extensions/sandbox.ts
templates/extensions/sandbox-core.ts
templates/extensions/mcp.ts
templates/extensions/mcp-core.ts
templates/extensions/subagent.ts
templates/extensions/subagent-core.ts
templates/extensions/plan-mode.ts
templates/extensions/plan-mode-core.ts
```

保留：

```text
templates/extensions/safety-core.ts
templates/extensions/safety.ts
templates/extensions/overrides-core.ts
templates/extensions/overrides.ts
templates/extensions/intercept-core.ts
templates/extensions/intercept.ts
templates/extensions/events-core.ts
templates/extensions/events.ts
templates/extensions/module-types.ts
```

保留的 L4 模块不纳入本次 benchmark 验收。

### 5.4 新增清单

```text
templates/project/                 # 基础项目骨架
templates/generated/mcp/
templates/generated/skills/
templates/generated/subagent/
templates/generated/plan-mode/
runtime/src/subagent/
scripts/generate-templates.ts
benchmark/e2e/
docs/未实现功能.md                # 本地文件，gitignore
```

---

## 6. Runtime 设计

### 6.1 旧插件代码清理

删除旧 `PluginRegistry` 和 `PiAgentPlugin` 抽象。  
删除旧 `create*Capability` 插件适配器。  
删除沙箱相关 API。

`runtime/src/index.ts` 只导出：

```ts
export { GeneratorRegistry } from "./generator/registry.js";
export type { CapabilityGenerator, GenerateContext, GeneratedFile } from "./generator/types.js";
export { writeGeneratedFiles, applyPartialUpdate } from "./generator/writer.js";
export { subagentGenerator, mcpGenerator, skillsGenerator, planModeGenerator } from "./generators/index.js";
export { SubagentRunner } from "./subagent/runner.js";
export { createLocalProcessBackend } from "./subagent/local-process.js";
```

### 6.2 Generator

四个 generator 的职责：

| Generator | ID | 输出 |
|---|---|---|
| `mcpGenerator` | `capability.mcp` | `extensions/mcp.ts`、`extensions/mcp-core.ts`、`mcp.example.json`、`README.md` |
| `skillsGenerator` | `capability.skills` | `skills/README.md`、`skills/_example/SKILL.md` |
| `subagentGenerator` | `capability.subagent` | `extensions/subagent.ts`、`extensions/subagent-core.ts`、`agents/README.md`、`agents/_example.md` |
| `planModeGenerator` | `capability.plan-mode` | `extensions/plan-mode.ts`、`extensions/plan-mode-core.ts` |

所有 generator：

- 输出 `GeneratedFile[]`；
- 生成代码不得包含 `from "@pi-agent-builder/runtime"`；
- 生成代码不得包含 `require("@pi-agent-builder/runtime")`；
- 输出与 `templates/generated/` 快照完全一致。

### 6.3 Subagent 内部基础设施

原 `IsolationManager` / `InstancePool` / `local-process` 合并、重命名为：

```text
runtime/src/subagent/
├── types.ts
├── runner.ts
└── local-process.ts
```

`SubagentRunner` 提供：

```ts
export interface SubagentRunOptions {
  id: string;
  cwd: string;
  piHome: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  timeoutMs?: number;
  maxOutputBytes?: number;
  signal?: AbortSignal;
}

export interface SubagentRunResult {
  id: string;
  pid?: number;
  exitCode: number;
  stdout: string;
  stderr: string;
  truncated: boolean;
}

export class SubagentRunner {
  constructor(options?: { maxParallel?: number; timeoutMs?: number; maxOutputBytes?: number });
  run(options: SubagentRunOptions): Promise<SubagentRunResult>;
  runAll(options: SubagentRunOptions[]): Promise<SubagentRunResult[]>;
  destroyAll(): Promise<void>;
}
```

它只用于：

- 宿主侧测试；
- generator 的参考实现；
- 未来需要宿主侧编排 Subagent 的场景。

生成物中的 `extensions/subagent.ts` 必须自包含，不 import 这个类。

### 6.4 快照与同步

新增 `scripts/generate-templates.ts`：

```bash
npx tsx scripts/generate-templates.ts
```

行为：

1. 注册四个 generator；
2. 调用 generator 得到 `GeneratedFile[]`；
3. 写入 `templates/generated/<capability>/`；
4. 如果内容有变化，打印 diff 提示。

新增快照测试：

- 读取 `templates/generated/`；
- 重新运行 generator；
- 断言文件集合和内容一致。

目的：防止模板和 generator 漂移。

### 6.5 Runtime 测试

保留并扩展：

```text
runtime/tests/generator.test.ts
runtime/tests/generators.test.ts
runtime/tests/subagent-runner.test.ts
```

删除：

```text
runtime/tests/capabilities.test.ts
runtime/tests/skills.test.ts
runtime/tests/sandbox.test.ts
```

---

## 7. 基础模板

### 7.1 `templates/project/`

基础项目骨架包含：

```text
package.json
tsconfig.json
extensions/agent.ts
extensions/tools.ts
eval/cases.json
eval/run-eval.ts
scripts/check-manual.mjs
USER_MANUAL.md
README.md
```

`templates/project/` 是可复制的最终骨架，不是 generator 输出。  
`templates/generated/<capability>/` 是可选能力，由宿主 agent 按需叠加。

### 7.2 `package.json`

基础：

```json
{
  "name": "{{AGENT_NAME}}",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "check": "tsc --noEmit",
    "eval": "tsx eval/run-eval.ts",
    "check:manual": "node scripts/check-manual.mjs"
  },
  "pi": {
    "extensions": ["./extensions/agent.ts"]
  },
  "peerDependencies": {
    "@earendil-works/pi-coding-agent": "*",
    "typebox": "*"
  }
}
```

启用 MCP 时追加：

```json
{
  "dependencies": {
    "@modelcontextprotocol/sdk": "固定版本"
  }
}
```

启用 Skill 时追加：

```json
{
  "pi": {
    "skills": ["./skills"]
  }
}
```

### 7.3 `extensions/agent.ts` 装配约定

基础 `agent.ts` 只注册基础工具和命令。  
宿主 agent 按需插入：

```ts
import { registerMCP } from "./mcp";
import { registerSubAgent } from "./subagent";
import { registerPlanMode } from "./plan-mode";

export default function (pi: ExtensionAPI) {
  registerBaseTools(pi);
  registerMCP(pi);
  registerSubAgent(pi);
  registerPlanMode(pi);
}
```

未启用的能力不 import、不调用。

### 7.4 TypeBox 迁移

把所有生成物代码从：

```ts
import { Type } from "@sinclair/typebox";
```

迁移为：

```ts
import { Type } from "typebox";
```

迁移范围：

- `references/capabilities/L1-L5`；
- `templates/project/`；
- `templates/generated/`；
- `runtime/src/generators/`；
- benchmark 生成样例。

仓库根 `package.json` 增加 `typebox` devDependency 用于类型检查。  
生成物 `package.json` 通过 `peerDependencies` 声明 `typebox`。

---

## 8. MCP-lite

### 8.1 范围

支持：

- 本地 stdio MCP server；
- 远程 HTTP / SSE / Streamable HTTP MCP server；
- 文本结果；
- 静态 headers / env；
- `${ENV_VAR}` 展开；
- 连接超时、调用超时、输出截断；
- 工具名加 server 前缀。

不支持：

- OAuth / 动态认证；
- resources / prompts；
- 图片 / 资源 / 结构化内容；
- 复杂 JSON Schema → TypeBox 转换；
- 自动重连；
- 健康检查、限流、优先级。

### 8.2 文件

```text
extensions/mcp.ts
extensions/mcp-core.ts
mcp.json
mcp.example.json
README.md
```

### 8.3 配置 schema

`mcp.json`：

```json
{
  "servers": [
    {
      "name": "filesystem",
      "transport": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"],
      "env": {
        "LOG_LEVEL": "error"
      }
    },
    {
      "name": "remote-tools",
      "transport": "http",
      "url": "https://example.com/mcp",
      "headers": {
        "Authorization": "Bearer ${MY_MCP_TOKEN}"
      }
    }
  ]
}
```

TypeScript 接口：

```ts
export type MCPTransport = "stdio" | "http" | "sse";

export interface MCPServerConfig {
  name: string;
  transport: MCPTransport;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
}

export interface MCPConfig {
  servers: MCPServerConfig[];
}
```

### 8.4 行为

1. 启动时从项目根目录读取 `mcp.json`；
2. 文件不存在：记录一次提示并跳过，不报错；
3. 对每个 server：
   - `stdio`：创建 `StdioClientTransport`；
   - `http` / `sse`：创建 SDK 对应的远程 transport；
4. 连接超时默认 10 秒；
5. `listTools()` 成功后，为每个工具注册 Pi tool：
   - 名称：`${server.name}_${tool.name}`；
   - 描述：MCP tool description；
   - 参数：`Type.Any()`；
6. 工具执行时：
   - `callTool({ name, arguments })`；
   - 只提取文本内容；
   - 输出超过 `maxOutputBytes` 时截断并追加提示；
   - 调用超时默认 60 秒；
7. server 连接失败：记录警告，继续加载其他 server；
8. 所有 server 都失败：agent 仍可正常启动。

### 8.5 错误处理

- 配置 JSON 非法：提示错误，跳过 MCP；
- `${ENV_VAR}` 缺失：使用空字符串并警告；
- MCP server 退出：该 server 的工具调用返回错误；
- 工具名冲突：加 server 前缀后仍冲突时，后者跳过并警告。

### 8.6 E2E

`benchmark/e2e/mcp.test.ts`：

1. **本地 stdio 真实 MCP**
   - 使用 `@modelcontextprotocol/server-filesystem`；
   - 准备临时目录和测试文件；
   - 生成物连接后调用 read/list 工具；
   - 断言返回文件内容。
2. **远程 HTTP 真实 transport**
   - 在测试进程内启动本地 HTTP MCP server；
   - 生成物通过 `transport: "http"` 连接；
   - 断言 `listTools` 和 `callTool`。
3. **真实模型 smoke**
   - 使用 DeepSeek `deepseek-v4-flash`；
   - 通过真实 Pi 进程加载生成物；
   - prompt 要求调用 MCP 工具读取测试文件；
   - 断言最终输出包含文件内容。
4. **配置缺失**
   - 不提供 `mcp.json`；
   - 断言 agent 正常启动，无 MCP 工具。

### 8.7 未实现边界

写入 `docs/未实现功能.md`：

- OAuth / 动态认证；
- MCP resources / prompts；
- 图片 / 资源 / 结构化内容；
- JSON Schema → TypeBox 完整转换；
- 自动重连、健康检查、限流；
- 远程公网 MCP 的固定测试环境。

---

## 9. Skill：Pi 原生

### 9.1 范围

使用 Pi 原生 Skills 系统，不自研 skill 工具。

支持：

- 项目级 `./skills/`；
- 手动放入 `<name>/SKILL.md`；
- Pi 自动发现；
- system prompt 注入 skill 名称和描述；
- `/skill:<name>` 命令。

不支持：

- `~/.pi/agent/skills/`、`~/.agents/skills/` 等全局目录；
- `list_skills` / `read_skill` / `use_skill` / `create_skill` 自定义工具；
- `/skill-import` 命令；
- `import_skill` 工具；
- URL / Git 导入；
- 远程 skill 市场。

### 9.2 文件

```text
skills/README.md
skills/_example/SKILL.md
```

`skills/README.md` 内容：

- skill 目录格式；
- frontmatter 字段；
- 如何手动复制；
- 如何用 `/skill:<name>` 调用；
- 安全提示：skill 可以指示模型执行操作，使用前请审查。

`skills/_example/SKILL.md`：

```markdown
---
name: example
description: 示例 skill，说明 skill 的目录结构和调用方式
---

当用户要求使用示例 skill 时，回复：

> example skill loaded successfully.
```

### 9.3 package.json

```json
{
  "pi": {
    "skills": ["./skills"]
  }
}
```

### 9.4 E2E

`benchmark/e2e/skills.test.ts`：

1. 生成一个测试项目，包含：
   ```text
   skills/test-skill/SKILL.md
   ```
2. 启动真实 Pi RPC：
   ```bash
   pi --mode rpc --no-session
   ```
3. 发送：
   ```json
   {"type":"get_commands"}
   ```
4. 断言返回命令列表包含：
   ```text
   name: "skill:test-skill"
   source: "skill"
   ```
5. 不依赖模型调用。

### 9.5 未实现边界

写入 `docs/未实现功能.md`：

- 全局/用户级 skill 目录；
- 自定义 skill 管理工具；
- 自动导入、URL/Git 导入；
- skill 搜索、版本管理、远程市场。

---

## 10. Subagent：SA2-official-lite

### 10.1 范围

支持：

- single 模式；
- 生成物内 `./agents/*.md`；
- agent frontmatter：`name`、`description`、`tools`、`model`；
- 独立 `pi` 子进程；
- 官方 `--mode json` 事件流解析；
- 并发上限；
- 超时；
- 取消；
- 输出截断；
- 错误返回。

不支持：

- parallel；
- chain；
- `agentScope`；
- 项目 trust 确认；
- 全局 `~/.pi/agent/agents/`；
- 完整官方 TUI / usage / streaming 展示。

### 10.2 文件

```text
extensions/subagent.ts
extensions/subagent-core.ts
agents/README.md
agents/_example.md
```

### 10.3 Agent 定义格式

```markdown
---
name: worker
description: General-purpose subagent with isolated context
tools: read, grep, find, ls, bash
model: deepseek-v4-flash
---

你是一个 worker agent，负责独立完成委派任务。

完成后输出：

## Completed
完成了什么。

## Files Changed
- `path/to/file` - 修改内容

## Notes
需要主 agent 知道的信息。
```

规则：

- 文件名不作为 agent 名称，`name` frontmatter 才是；
- `name` 必须唯一；
- 缺少 `name` 或 `description` 的 agent 跳过并警告；
- `tools` 为空或不填：使用 Pi 默认工具；
- `model` 不填：使用当前 Pi 默认模型。

### 10.4 工具接口

```ts
run_subagent({
  agent: string,
  task: string,
  cwd?: string
})
```

返回：

```ts
{
  content: [{ type: "text", text: string }],
  details: {
    agent: string;
    exitCode: number;
    usage?: {
      input: number;
      output: number;
      cost: number;
      turns: number;
    };
    stderr?: string;
    truncated?: boolean;
  }
}
```

### 10.5 执行流程

1. 读取 `./agents/*.md`；
2. 按 `name` 查找 agent；
3. 找不到：返回可用 agent 列表；
4. 构造 `pi` 参数：

```bash
pi --mode json -p --no-session \
  [--model <model>] \
  [--tools <tools>] \
  --append-system-prompt <临时文件> \
  "Task: <task>"
```

5. 使用 `getPiInvocation` 官方模式解析 `pi` 可执行入口；
6. 解析 stdout JSON 行：
   - `message_end`：收集 assistant message；
   - `tool_result_end`：记录工具结果；
   - 忽略无法解析的行；
7. 提取最后一个 assistant 的文本内容；
8. 输出截断；
9. 返回结果。

### 10.6 隔离、并发、超时、截断

- 每个子进程使用独立 `cwd`；
- 默认不覆盖 `PI_CODING_AGENT_DIR`，继承父进程认证环境，避免丢失 API key；
- 需要独立 Pi home 时，通过 `piHome` 显式传入；
- 默认并发上限：4；
- 默认超时：10 分钟；
- 默认输出上限：50 KB；
- abort signal：`SIGTERM`，5 秒后 `SIGKILL`；
- 子进程日志只保留在内存中，不写全局文件。

### 10.7 错误处理

- 未知 agent：返回可用列表；
- `pi` 不存在：返回 spawn error；
- 子进程非 0 退出：返回 stderr + exitCode；
- JSON 解析失败：忽略该行；
- 超时：kill 子进程并返回 timeout 错误；
- 输出过大：截断并标记 `truncated: true`。

### 10.8 安全

`agents/README.md` 必须包含安全提示：

- `./agents/*.md` 是项目内可执行提示词；
- 它可能指示模型读取文件、执行 bash；
- 只在自己信任的项目中使用；
- 不要把不可信仓库的 `agents/` 直接交给 subagent。

本次不实现项目 trust 确认，写入 `docs/未实现功能.md`。

### 10.9 E2E

`benchmark/e2e/subagent.test.ts`：

1. 生成临时项目，包含 `agents/_example.md`；
2. 使用真实 DeepSeek：
   ```text
   provider: deepseek
   model: deepseek-v4-flash
   ```
3. 调用：
   ```json
   { "agent": "worker", "task": "Reply with exactly SUBAGENT_OK" }
   ```
4. 断言输出包含 `SUBAGENT_OK`；
5. 测试 unknown agent；
6. 测试超时；
7. 测试输出截断；
8. 测试 abort。

### 10.10 未实现边界

写入 `docs/未实现功能.md`：

- parallel 模式；
- chain 模式与 `{previous}`；
- `agentScope` / 全局 agents；
- 项目 trust 确认；
- 完整官方 TUI / usage / streaming；
- 子代理之间共享状态；
- 多 provider 兼容性测试。

---

## 11. Plan Mode：PM-Official-lite

### 11.1 范围

保留：

- `/plan` 切换只读模式；
- `/todos` 显示计划进度；
- 只读模式下禁用 `write` / `edit`；
- bash allowlist；
- 从 `Plan:` 段落提取编号步骤；
- `[DONE:n]` 标记完成步骤；
- `ctx.hasUI` 保护。

不保留：

- `--plan` flag；
- `Ctrl+Alt+P`；
- 状态栏 / widget；
- 会话恢复持久化；
- `before_agent_start` 上下文注入；
- 交互式“执行 / 细化计划”；
- 完整官方示例的 `context` / `turn_end` / `agent_end` 流程。

### 11.2 文件

```text
extensions/plan-mode.ts
extensions/plan-mode-core.ts
```

### 11.3 核心逻辑

`plan-mode-core.ts` 参考官方 `utils.ts`，提供：

```ts
export function isSafeCommand(command: string): boolean;
export interface TodoItem {
  step: number;
  text: string;
  completed: boolean;
}
export function extractTodoItems(message: string): TodoItem[];
export function extractDoneSteps(message: string): number[];
export function markCompletedSteps(text: string, items: TodoItem[]): number;
```

`plan-mode.ts` 行为：

1. 注册 `/plan`：
   - 切换 `enabled`；
   - enabled 时移除 `write` / `edit`；
   - disabled 时恢复原工具；
   - 使用 `ctx.hasUI` 保护 notify。
2. 注册 `/todos`：
   - 没有步骤时提示；
   - 有步骤时输出 `[x] / [ ]` 列表。
3. `tool_call`：
   - enabled 且 tool 是 `write` / `edit`：block；
   - enabled 且 tool 是 `bash`：`isSafeCommand` 为 false 时 block；
   - 其他情况放行。
4. `message_end` / `turn_end`：
   - 解析 `Plan:` 步骤；
   - 解析 `[DONE:n]`；
   - 更新内存中的 `TodoItem[]`。
5. `session_start`：
   - 新会话时重置状态；
   - 不持久化。

### 11.4 E2E

`benchmark/e2e/plan-mode.test.ts`：

1. 启动真实 Pi RPC：
   ```bash
   pi --mode rpc --no-session -e extensions/plan-mode.ts
   ```
2. 发送：
   ```json
   {"type":"prompt","message":"/plan"}
   ```
3. 验证 `/plan` 命令可用；
4. 发送危险 bash 请求，断言被 block；
5. 发送安全 bash 请求，断言放行；
6. 发送包含 `Plan:` 和 `[DONE:1]` 的消息，查询 `/todos` 输出；
7. 使用 DeepSeek `deepseek-v4-flash` 做一次真实计划生成 smoke test。

### 11.5 未实现边界

写入 `docs/未实现功能.md`：

- `--plan` flag；
- `Ctrl+Alt+P`；
- 状态栏 / widget；
- 会话恢复持久化；
- `before_agent_start` 上下文注入；
- 交互式执行/细化；
- 完整官方示例的上下文过滤和进度展示。

---

## 12. 协议与文档

### 12.1 更新清单

```text
PROTOCOL.md
AGENTS.md
SKILL.md
README.md
templates/PLUGIN_GUIDE.md -> templates/GENERATOR_GUIDE.md
docs/capability-matrix.md
docs/capability-matrix/capabilities.yaml
docs/capability-matrix/capabilities.types.ts
任务进程.md
.gitignore
```

### 12.2 PROTOCOL / AGENTS / SKILL

统一为：

- 四阶段协议：澄清 / 生成 / 验证 / 迭代；
- 只描述四个目标能力；
- 明确 `templates/project/` + `templates/generated/` 的使用方式；
- 明确生成物不得 import runtime；
- 明确统一使用 `typebox`；
- 加入官方优先原则；
- Phase 3 验证命令：
  ```bash
  npx tsc --noEmit
  npx tsx eval/run-eval.ts
  npm run check:manual
  ```

### 12.3 README

更新：

- 项目定位；
- 当前支持范围；
- 四能力说明；
- 安装方式；
- 生成物结构；
- benchmark / E2E 说明；
- Pi 0.84.1 基线；
- 指向 `docs/未实现功能.md` 的说明（但不提交该文件）。

### 12.4 能力矩阵

删除或标记为“已移除”：

- `sandbox-multi-isolation`；
- `sandbox-os`；
- `isolation-local`（保留为 Subagent 内部基础设施，不作为独立能力）；
- 所有沙箱相关验收标准。

更新四个目标能力的状态、模块路径和 benchmark 状态。

### 12.5 `docs/未实现功能.md`

该文件加入 `.gitignore`，内容至少包含：

- MCP 生产级欠缺；
- 已删除的沙箱化隔离；
- Subagent parallel/chain/full；
- Plan Mode full；
- 全局 skill / agent；
- runtime 版本守卫；
- L4 不纳入本次范围；
- 远程公网 MCP 测试限制。

### 12.6 `.gitignore`

新增：

```gitignore
docs/未实现功能.md
```

---

## 13. Benchmark 与 E2E

### 13.1 快速 benchmark

`npm run benchmark` 改为任务驱动：

1. 读取 `benchmark/tasks/*.md`；
2. 对每个任务要求存在 `benchmark/outputs/<task>/`；
3. 缺少产物：记录失败；
4. 对每个产物运行：
   - `npx tsc --noEmit`；
   - `npx tsx eval/run-eval.ts`；
   - `npm run check:manual`；
5. 输出：
   - 任务覆盖率；
   - 编译通过率；
   - eval 通过率；
   - manual 通过率；
6. 结果写入 `benchmark/results.json`，并记录：
   - git commit；
   - Pi 版本；
   - 生成时间；
   - 任务总数 / 通过数。

### 13.2 真实 E2E

新增：

```bash
npm run test:e2e
```

测试内容：

| 测试 | 真实依赖 | 说明 |
|---|---|---|
| MCP stdio | 本地真实 MCP server | filesystem server |
| MCP HTTP | 本地真实 HTTP transport | 测试进程内 server |
| MCP 模型 smoke | DeepSeek `deepseek-v4-flash` | 真实 Pi 进程调用工具 |
| Skill | 真实 Pi RPC | `get_commands` 断言 skill 命令 |
| Subagent | 真实 Pi + DeepSeek | `SUBAGENT_OK` |
| Plan Mode | 真实 Pi RPC + DeepSeek | `/plan`、bash allowlist、`[DONE:n]` |

### 13.3 环境隔离

- 每个 E2E 使用临时目录；
- 设置独立 `PI_CODING_AGENT_DIR`；
- 不修改用户全局 Pi 配置；
- 测试结束清理临时目录和子进程；
- 真实模型调用允许少量重试，但必须记录失败原因。

### 13.4 模型

统一使用：

```text
provider: deepseek
model: deepseek-v4-flash
```

要求：

- API key 已配置；
- 测试 prompt 简单、可断言；
- 不依赖开放式模型输出；
- 模型不可用时，E2E 标记为 skipped，而不是 silently pass。

### 13.5 失败策略

- 快速 benchmark：任何任务缺少产物、编译失败、eval 失败、manual 失败都算失败；
- E2E：真实外部依赖失败时输出明确错误；
- 模型相关测试：允许 `E2E_SKIP_MODEL=1` 跳过，但默认不跳过。

---

## 14. 安全与兼容性

### 14.1 Pi / TypeBox 基线

- Pi：`0.84.1`；
- TypeBox：Pi bundle `typebox@1.3.7`；
- 生成物 README 明确：
  ```text
  本 agent 基于 Pi 0.84.1 生成并验证。
  推荐 Pi >= 0.84.1。
  ```

### 14.2 版本守卫

本次不做运行时版本检查。  
`docs/未实现功能.md` 记录：

- 低于 0.84.1 拒绝加载；
- 高于已测试范围仅警告；
- 多版本 CI 矩阵。

### 14.3 MCP 密钥

- `mcp.json` 支持 `${ENV_VAR}`；
- 不把 token 写死在生成物；
- `mcp.example.json` 只使用占位符；
- `mcp.json` 默认加入生成物 `.gitignore` 建议。

### 14.4 agents / skills 安全

- `agents/README.md` 和 `skills/README.md` 必须包含安全提示；
- 项目内 agent / skill 是 repo-controlled 内容；
- 只在自己信任的项目中使用；
- 本次不实现 trust 确认，写入 `docs/未实现功能.md`。

### 14.5 Subagent 子进程安全

- 使用 `spawn` 而非 shell；
- 参数数组传递，不拼接 shell 字符串；
- 超时后 SIGTERM + SIGKILL；
- 输出截断；
- 不主动注入敏感环境变量；默认继承父进程认证环境以确保模型可用；
- 只有显式配置 `piHome` 时才覆盖 `PI_CODING_AGENT_DIR`。

---

## 15. 验收标准

### 15.1 通用

- [ ] 生成物不 import `@pi-agent-builder/runtime`；
- [ ] 生成物不 import `@sinclair/typebox`；
- [ ] 生成物 `package.json` 声明 `typebox` peerDependency；
- [ ] 生成物包含 `USER_MANUAL.md`；
- [ ] 生成物包含 `eval/`；
- [ ] `npm run check:manual` 通过；
- [ ] `npx tsc --noEmit` 通过；
- [ ] `npx tsx eval/run-eval.ts` 通过。

### 15.2 MCP

- [ ] `mcp.json` 不存在时不报错；
- [ ] 本地 stdio MCP server 能连接、发现工具、调用工具；
- [ ] 远程 HTTP MCP server 能连接、发现工具、调用工具；
- [ ] `${ENV_VAR}` 展开正确；
- [ ] 输出截断生效；
- [ ] server 失败不影响 agent 启动；
- [ ] 真实 DeepSeek smoke test 通过。

### 15.3 Skill

- [ ] `./skills/<name>/SKILL.md` 被 Pi 自动发现；
- [ ] `pi --mode rpc` 的 `get_commands` 返回 `skill:<name>`；
- [ ] 不生成自定义 skill 工具；
- [ ] `skills/README.md` 包含安全提示。

### 15.4 Subagent

- [ ] `./agents/*.md` 被正确解析；
- [ ] `run_subagent({ agent, task })` 能启动真实 `pi` 子进程；
- [ ] 真实 DeepSeek 返回 `SUBAGENT_OK`；
- [ ] unknown agent 返回可用列表；
- [ ] 超时能 kill 子进程；
- [ ] 输出截断生效；
- [ ] abort 能 kill 子进程。

### 15.5 Plan Mode

- [ ] `/plan` 可切换只读模式；
- [ ] 只读模式下 `write` / `edit` 被禁用；
- [ ] 危险 bash 被 block；
- [ ] 安全 bash 被放行；
- [ ] `Plan:` 步骤能被提取；
- [ ] `[DONE:n]` 能更新进度；
- [ ] `/todos` 能显示进度；
- [ ] 真实 Pi RPC + DeepSeek smoke test 通过。

### 15.6 Benchmark

- [ ] 任务驱动，缺少产物即失败；
- [ ] 四个目标能力都有对应 benchmark 任务；
- [ ] 每个产物都跑 `check:manual`；
- [ ] `results.json` 包含环境元数据；
- [ ] E2E 默认跑真实 DeepSeek，可显式跳过。

---

## 16. 实施顺序

1. 清理旧插件代码和 sandbox 代码；
2. 重构 runtime 为 generator + Subagent 内部基础设施；
3. 建立 `templates/project/` 和 `templates/generated/`；
4. 完成 `@sinclair/typebox` → `typebox` 迁移；
5. 实现 SK-Native；
6. 实现 Subagent SA2-official-lite；
7. 实现 Plan Mode PM-Official-lite；
8. 实现 MCP-lite；
9. 更新协议与文档；
10. 改造 benchmark；
11. 新增真实 E2E；
12. 写 `docs/未实现功能.md`；
13. 全量验证；
14. 更新 `任务进程.md` 和能力矩阵。

---

## 17. 风险与缓解

| 风险 | 缓解 |
|---|---|
| Pi / TypeBox API 漂移 | 固定 0.84.1 基线；`docs/未实现功能.md` 记录版本守卫；后续加多版本 CI |
| DeepSeek 输出不稳定 | 测试 prompt 简单可断言；允许少量重试；E2E 可显式跳过模型 |
| 本地 HTTP MCP server 不等同公网远程 | 文档明确为“真实 transport 测试”，公网远程测试写入未实现 |
| templates/generated 与 generator 漂移 | 快照测试 + `generate-templates.ts` |
| 生成物离开仓库后找不到 typebox | 使用 Pi 自带 `typebox` + peerDependencies |
| 旧 L4 代码与新协议不一致 | L4 保留但明确不在本次范围；后续单独设计 |
| 当前工作区未提交改动多 | 实现前先整理分支和提交策略；设计文档单独提交 |

---

## 18. 参考来源

官方示例：

```text
node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/
node_modules/@earendil-works/pi-coding-agent/examples/extensions/plan-mode/
node_modules/@earendil-works/pi-coding-agent/examples/extensions/dynamic-resources/
```

官方文档：

```text
node_modules/@earendil-works/pi-coding-agent/docs/skills.md
node_modules/@earendil-works/pi-coding-agent/docs/packages.md
node_modules/@earendil-works/pi-coding-agent/docs/extensions.md
node_modules/@earendil-works/pi-coding-agent/docs/json.md
node_modules/@earendil-works/pi-coding-agent/docs/rpc.md
node_modules/@earendil-works/pi-coding-agent/docs/usage.md
```

关键结论：

- Pi 核心不内置 MCP、subagent、plan mode、to-dos；
- Pi 官方提供 subagent / plan-mode 示例；
- Pi 原生支持 Skills；
- Pi bundle `typebox`；
- Pi 支持 `--mode json` 和 `--mode rpc`，可用于 E2E。

---

## 19. 下一步

1. 用户评审本设计文档；
2. 评审通过后，进入实现计划编写；
3. 实现计划按第 16 节顺序拆分为可执行任务；
4. 每个任务完成后运行对应验证命令；
5. 最终更新 README、能力矩阵和 `任务进程.md`。
