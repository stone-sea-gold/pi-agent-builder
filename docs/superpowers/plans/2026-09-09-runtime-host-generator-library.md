# Runtime 宿主侧可执行生成器插件库 — 构建计划

> 日期：2026-09-09  
> 状态：计划稿  
> 核心目标：将 `@pi-agent-builder/runtime` 构建为 **宿主侧可执行生成器插件库**，生成自包含的子 agent 代码，不进入生成物。

---

## 1. 背景与目标

当前项目中存在两类代码：

1. `templates/extensions/`：给生成物使用的散装模块骨架；
2. `runtime/`：已经有一些插件能力代码，但形态偏向“在生成物内激活”。

根据最新决策，我们希望调整为：

> **runtime 作为项目的一部分，只在宿主 agent 构建/修改子 agent 时发挥作用；生成物本身不依赖 runtime。**
>
> 如果用户对生成物有修改需求，只需在宿主 agent 中提出指令，宿主 agent 调用 runtime 的生成器重新生成或局部更新代码。

因此，runtime 的核心形态从“运行时插件”转为 **可执行生成器插件库**。

---

## 2. 目标架构

```text
runtime/
├── package.json
├── README.md
├── src/
│   ├── index.ts
│   ├── generator/
│   │   ├── types.ts              # GeneratedFile / GenerateContext / CapabilityGenerator
│   │   ├── registry.ts           # GeneratorRegistry
│   │   └── writer.ts             # 将生成结果写入磁盘 / dry-run
│   ├── capabilities/
│   │   ├── subagent.generator.ts
│   │   ├── mcp.generator.ts
│   │   ├── skills.generator.ts
│   │   ├── sandbox.generator.ts
│   │   └── plan-mode.generator.ts
│   ├── isolation/                # 宿主侧隔离/编排（保留）
│   └── concurrency/              # 宿主侧并发池（保留）
├── tests/
│   ├── generator.test.ts
│   ├── subagent.generator.test.ts
│   ├── mcp.generator.test.ts
│   ├── skills.generator.test.ts
│   ├── sandbox.generator.test.ts
│   └── plan-mode.generator.test.ts
└── examples/
```

---

## 3. 核心概念

### 3.1 GeneratedFile

```ts
interface GeneratedFile {
  path: string;
  content: string;
}
```

### 3.2 GenerateContext

```ts
interface GenerateContext {
  agentName: string;
  outputDir: string;
  userLanguage: "zh" | "en";
  existingFiles?: Map<string, string>;
}
```

### 3.3 CapabilityGenerator

```ts
interface CapabilityGenerator {
  id: string;
  name: string;
  version: string;
  generate(ctx: GenerateContext, config: unknown): Promise<GeneratedFile[]>;
}
```

---

## 4. 各能力生成器职责

### 4.1 Sub-agent Generator

- 输入：`testMode`、`maxParallel`、`agentsDir`、`command`。
- 输出：
  - `extensions/subagent.ts`（自包含实现，不依赖 runtime）；
  - 如果支持 agents 定义，则生成 `agents/*.md` 示例。
- 能力边界：
  - 生成独立的 `run_subagent` 工具；
  - testMode 返回固定结果；
  - 真实模式通过子进程/CLI 调用 `pi` 或自定义命令。
- 宿主侧仍使用 `IsolationSandbox` / `InstancePool` 验证生成物。

### 4.2 MCP Generator

- 输入：`testMode`、`servers`、`reloadAfterCreate` 等。
- 输出：
  - `extensions/mcp.ts`（自包含 MCP client 代码）；
  - 如果必要，生成 `package.json` 中 MCP SDK 的依赖说明。
- 能力边界：
  - testMode 只生成 `mcp_echo`；
  - 真实模式生成连接 stdio/HTTP server 的代码；
  - 不在生成物中引入 runtime 依赖。

### 4.3 Skills Generator

- 输入：`skillDirs`、`reloadAfterCreate`。
- 输出：
  - `extensions/skills.ts`；
  - `skills-core.ts`（纯逻辑）；
  - 可选生成示例 skill。
- 能力边界：
  - 生成物拥有 `list_skills` / `read_skill` / `use_skill` / `create_skill`；
  - 生成物自包含，不依赖 runtime。

### 4.4 Sandbox Generator

- 这里需要区分两层：
  1. **宿主侧多实例隔离**：继续使用 runtime 的 `IsolationSandbox` / `InstancePool`，不进入生成物；
  2. **生成物内 OS 命令沙箱**（可选）：由生成器产出 `extensions/sandbox.ts` 自包含代码。
- 本计划默认优先实现宿主侧隔离，并保留生成物内 OS sandbox 生成器作为可选能力。

### 4.5 Plan Mode Generator

- 输入：`allowedBashCommands`、`disabledTools`、`commandName`。
- 输出：
  - `extensions/plan-mode.ts`；
  - `plan-mode-core.ts`；
  - 相关命令 `/plan`、`/todos`。
- 生成物自包含，不依赖 runtime。

---

## 5. 与现有代码的关系

### 5.1 需要重构

- 现有 `runtime/src/capabilities/*.ts` 是“Pi 内激活插件”形态；
- 需重构为 **generator 形态**，从“注册到 Pi”变成“产出文件内容”。

### 5.2 需要保留

- `runtime/src/isolation/`；
- `runtime/src/concurrency/`；
- `PluginRegistry` 可以演化为 `GeneratorRegistry`，或同时保留两种语义。

### 5.3 需要清理/合并

- `templates/extensions/` 中的 L5 散装模块与 runtime generator 输出可能重复；
- 建议：
  - `templates/extensions/` 保留为“人类可读参考模板”；
  - runtime generators 成为“唯一可执行权威生成源”；
  - 逐步让生成物从 runtime generator 产出，而不是手工复制 templates。

---

## 6. 生成流程

### 6.1 生成新 agent

```text
用户需求
  ↓
宿主 agent（读取 PROTOCOL.md）
  ↓
调用 runtime generator
  ↓
得到 GeneratedFile[] 文件集
  ↓
写入目标项目目录
  ↓
运行 tsc / eval / check:manual
  ↓
交付自包含 agent
```

### 6.2 修改已有 agent

```text
用户提出修改
  ↓
宿主 agent 读取现有生成物
  ↓
选择对应 generator + 新配置
  ↓
只重新生成受影响文件（或 diff）
  ↓
同步 USER_MANUAL.md
  ↓
重新验证
```

---

## 7. 实施阶段

### Phase A：定义 Generator 核心

- 新建 `runtime/src/generator/types.ts`
- 新建 `runtime/src/generator/registry.ts`
- 新建 `runtime/src/generator/writer.ts`
- 增加单元测试

验收：
- 能注册/列出 generator；
- 能调用 generator 得到文件列表；
- 能写入目录或 dry-run。

### Phase B：重构现有 capability 为 generator

- 把 `subagent.ts` / `mcp.ts` / `skills.ts` / `sandbox.ts` / `plan-mode.ts` 改为 `*.generator.ts`
- 保留 testMode 输出能力
- 删除或降级旧的“Pi 激活插件”实现

验收：
- 每个 generator 能生成对应文件内容；
- 生成的代码不 import `@pi-agent-builder/runtime`。

### Phase C：接入宿主生成协议

- 更新 `PROTOCOL.md` / `SKILL.md` / `AGENTS.md`
- 更新 `templates/PLUGIN_GUIDE.md`
- 增加“宿主 agent 调用 runtime generator 的步骤说明”

验收：
- 元 agent 在需要 MCP/Sub-agent/Skills/Plan Mode 时，能知道调用哪个 generator。

### Phase D：生成自包含样例与 benchmark

- 为每个 generator 生成 `benchmark/outputs/` 样例
- 每个样例必须：
  - `npx tsc --noEmit`
  - `npx tsx eval/run-eval.ts`
  - `npm run check:manual`
- 新增组合任务

验收：
- 所有能力样例 compile/eval/manual 通过。

### Phase E：独立验证与文档

- 更新能力矩阵
- 独立答卷复测
- 编写 runtime generator 使用文档

---

## 8. 测试策略

- **单元测试**：验证 generator 输出内容包含预期代码段；
- **快照测试**：保存生成结果作为快照，防止无意变化；
- **编译测试**：把生成结果写入临时项目并运行 `tsc --noEmit`；
- **eval 测试**：运行生成项目的 eval；
- **manual 测试**：运行 `check:manual`。

---

## 9. 验收标准

1. runtime 是宿主侧 generator 库，生成物不依赖 runtime；
2. 每个能力都有对应 generator；
3. 每个 generator 能生成自包含代码；
4. 生成物通过编译、eval、manual 校验；
5. 用户修改需求只需在宿主 agent 中提出；
6. 能力矩阵与 benchmark 同步更新。

---

## 10. 风险与对策

| 风险 | 对策 |
|---|---|
| generator 输出与模板不一致 | 以 generator 为唯一权威，模板降级为参考 |
| 生成代码难以维护 | 保持 generator 小函数、模块化、单元测试 |
| 生成物仍误依赖 runtime | 测试中检查生成文件不包含 runtime import |
| 修改时全量重写 | 支持局部文件生成和 diff 更新 |
| 能力组合复杂 | 提供组合生成器或流水线 |

---

## 11. 已确认决策

1. **完全采用 `GeneratorRegistry`**
   - 在功能不受影响的前提下，用 GeneratorRegistry 取代原 PluginRegistry 作为宿主侧生成器注册中心。
2. **修改采用局部更新**
   - 用户修改生成物时，只重新生成受影响的文件，不做全量重写。
3. **统一放在 runtime 包内**
   - 不拆分为多个 npm 子包，所有 generator 统一由 `@pi-agent-builder/runtime` 导出。
4. **自然语言转 config 由宿主 agent 负责**
   - runtime generator 只接收结构化 config；
   - 宿主 agent 负责理解用户自然语言需求并转换为 config；
   - 生成器保持确定性、可测试、可复现。
