# Phase 6 — Docs and Unimplemented Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把协议、README、生成器指南、能力矩阵和进度文档同步到四能力收敛后的状态，并创建本地 `docs/未实现功能.md` 记录所有明确不做/未实现项。

**Architecture:** 文档与代码同源；`PROTOCOL.md` 是 agent 无关核心，`AGENTS.md` 是通用入口，`SKILL.md` 是 Claude Code 适配层；`templates/GENERATOR_GUIDE.md` 只描述 generator / 快照工作流；`docs/未实现功能.md` 不提交。

**Tech Stack:** Markdown、YAML、TypeScript（能力矩阵生成脚本）。

---

### Task 1: 更新 `.gitignore`

**Files:**
- Modify: `.gitignore`

- [ ] **Step 1: 追加忽略项**

在 `.gitignore` 末尾加入：

```gitignore
docs/未实现功能.md
```

- [ ] **Step 2: 验证**

Run:

```bash
git check-ignore -v docs/未实现功能.md
```

Expected: 输出匹配规则 `docs/未实现功能.md`。

- [ ] **Step 3: Commit**

```bash
git add .gitignore
git commit -m "chore: ignore local unimplemented feature notes"
```

---

### Task 2: 创建 `docs/未实现功能.md`

**Files:**
- Create: `docs/未实现功能.md`（本地文件，不提交）

- [ ] **Step 1: 写入完整内容**

```markdown
# 未实现功能

> 本文件记录已明确删除、明确不做或尚未实现的边界。
> 本文件不提交到 git，仅作为本机工程备忘。

## 1. 已删除：沙箱化隔离

- OS 级文件系统/网络沙箱；
- `@anthropic-ai/sandbox-runtime`；
- `sandboxGenerator`；
- `templates/extensions/sandbox*.ts`；
- `createIsolationSandbox` 等对外沙箱 API；
- 能力矩阵中的 Sandbox / OS 沙箱条目；
- 相关 benchmark 任务与样例。

保留的 `SubagentRunner` 只作为 Subagent 内部进程/并发基础设施，不再对外宣称为沙箱能力。

## 2. MCP 生产级欠缺

- OAuth / 动态认证；
- MCP resources / prompts；
- 图片、资源、结构化内容返回；
- 复杂 JSON Schema → TypeBox 转换；
- 自动重连、断线恢复；
- 健康检查、限流、优先级；
- 多 server 配置冲突与路由策略；
- 远程公网 MCP 固定测试环境。

## 3. Subagent 未实现

- parallel 模式；
- chain 模式与 `{previous}` 占位符；
- 完整官方示例的 TUI / usage / streaming；
- `agentScope`、全局 `~/.pi/agent/agents/`；
- 项目 trust 确认（`confirmProjectAgents`）；
- 子代理之间共享状态；
- 多 provider 模型兼容矩阵。

## 4. Plan Mode 未实现

- `--plan` 启动 flag；
- `Ctrl+Alt+P` 快捷键；
- 状态栏 `setStatus`；
- 进度 widget `setWidget`；
- 会话恢复持久化 `appendEntry` / `sessionManager`；
- `before_agent_start` 上下文注入；
- 交互式“执行 / 细化计划”；
- 完整官方示例的 `context` / `turn_end` / `agent_end` 流程。

## 5. Skill 未实现

- 全局/用户级 skill 目录；
- 自定义 skill 工具（`list_skills` / `read_skill` / `use_skill` / `create_skill`）；
- `/skill-import` 命令；
- `import_skill` 工具；
- URL / Git 导入；
- 远程 skill 市场、搜索、版本管理。

## 6. 运行时兼容性守卫

- Pi 版本低于 0.84.1 时拒绝加载；
- Pi 版本高于已测试范围时警告；
- 多 Pi 版本 CI 矩阵；
- TypeBox 大版本漂移检测。

当前策略：只在 README / 设计文档中声明基线为 Pi 0.84.1，不做运行时版本检查。

## 7. L4 能力

L4 权限门禁、工具覆写、输入输出拦截保留现状，但不在本次四能力范围内：

- 不做 generator / template 化；
- 不纳入本次 benchmark 验收；
- 不保证与四能力组合时的完整行为。

## 8. 其他

- 远程/容器隔离后端；
- 后台任务、审计日志、可观测性；
- 自定义 model provider；
- 扩展事件总线；
- 状态持久化与会话恢复；
- 真实外部 agent 端到端评测指标（反思、多步规划等）。
```

- [ ] **Step 2: 验证被 git 忽略**

Run:

```bash
git status --short docs/未实现功能.md
```

Expected: 无输出。

- [ ] **Step 3: 不提交**

本任务不产生 commit。

---

### Task 3: 更新 `PROTOCOL.md`

**Files:**
- Modify: `PROTOCOL.md`

- [ ] **Step 1: 更新四阶段协议**

把 Phase 2 的生成范围收敛为：

```markdown
- 基础工具与命令（L1-L2）；
- 可选能力（按用户需求）：
  - MCP：复制 `templates/generated/mcp/`，生成 `mcp.json`；
  - Skill：复制 `templates/generated/skills/`，合并 `pi.skills`；
  - Subagent：复制 `templates/generated/subagent/`，生成 `agents/`；
  - Plan Mode：复制 `templates/generated/plan-mode/`。
- 生成物不得 import `@pi-agent-builder/runtime`；
- 生成物统一使用 `typebox`，不得使用 `@sinclair/typebox`。
```

- [ ] **Step 2: 加入官方优先原则**

在「通用守则」加入：

```markdown
- 如果 Pi 官方包、官方文档或官方示例已经提供同类能力，优先参考、裁剪或复用官方实现；
- 不要从零发明协议或 API；
- 生成物必须包含 `eval/`、`USER_MANUAL.md`、`README.md`；
- 生成物必须用 `./skills/`、`./agents/`、`mcp.json` 等明确目录管理用户资源。
```

- [ ] **Step 3: 更新验证命令**

Phase 3 验证固定为：

```bash
npx tsc --noEmit
npx tsx eval/run-eval.ts
npm run check:manual
```

- [ ] **Step 4: Commit**

```bash
git add PROTOCOL.md
git commit -m "docs(protocol): scope to four capabilities"
```

---

### Task 4: 更新 `AGENTS.md`

**Files:**
- Modify: `AGENTS.md`

- [ ] **Step 1: 重写执行流程**

完整替换「执行流程」和「重要约束」为：

```markdown
## 执行流程

1. **澄清**：先了解用户要构建什么 agent；
2. **生成基础**：复制 `templates/project/` 到目标目录；
3. **按需叠加能力**：
   - MCP：复制 `templates/generated/mcp/`；
   - Skill：复制 `templates/generated/skills/`；
   - Subagent：复制 `templates/generated/subagent/`；
   - Plan Mode：复制 `templates/generated/plan-mode/`；
4. **手册**：生成完整 `USER_MANUAL.md`，覆盖所有工具和命令；
5. **验证**：运行 `npx tsc --noEmit`、`npx tsx eval/run-eval.ts`、`npm run check:manual`；
6. **迭代**：根据反馈做最小修改，并同步更新手册。

## 重要约束

- 不要发明 Pi API，所有代码模式以 `references/`、官方示例或 `templates/generated/` 为准；
- 生成物必须包含 `eval/`；
- 生成物必须包含 `USER_MANUAL.md`；
- 生成物不得 import `@pi-agent-builder/runtime`；
- 生成物不得 import `@sinclair/typebox`，统一使用 `typebox`；
- 修改工具/命令后必须同步更新 `USER_MANUAL.md`；
- 优先使用 Pi 官方示例，不重复造轮子。
```

- [ ] **Step 2: Commit**

```bash
git add AGENTS.md
git commit -m "docs(agents): align with four capability scope"
```

---

### Task 5: 更新 `SKILL.md`

**Files:**
- Modify: `SKILL.md`

- [ ] **Step 1: 更新 Phase 2**

把 references 列表改为：

```markdown
- references/pi-extension-api.md
- references/capabilities/L1-core-tools.md
- references/capabilities/L2-commands-state.md
- references/capabilities/L3-interactive-ui.md
- references/capabilities/L4-events-interception.md（仅用户明确要求时）
- references/capabilities/L5-advanced.md（仅四个目标能力时）
```

把生成范围改为：

```markdown
- 从 templates/project/ 复制基础项目；
- 按需从 templates/generated/{mcp,skills,subagent,plan-mode}/ 复制能力；
- 不生成 sandbox 能力；
- 生成物不 import runtime；
- 生成物统一使用 typebox。
```

- [ ] **Step 2: 更新 Guardrails**

完整替换为：

```markdown
## Guardrails
- Never write code without a verified pattern; prefer Pi official examples.
- Generated projects must be self-contained and must not import @pi-agent-builder/runtime.
- Use typebox, never @sinclair/typebox.
- Always include eval/ and USER_MANUAL.md.
- Keep generated projects within L1-L3 plus the four approved capabilities:
  MCP, Skill, Plan Mode, Subagent.
- Do not generate OS sandbox code.
```

- [ ] **Step 3: Commit**

```bash
git add SKILL.md
git commit -m "docs(skill): align with four capability scope"
```

---

### Task 6: 更新 README

**Files:**
- Modify: `README.md`
- Modify: `templates/project/README.md`

- [ ] **Step 1: 更新范围与指标**

至少包含：

- 项目定位：生成自包含 Pi 扩展 agent；
- 支持能力：MCP-lite、Pi 原生 Skill、Plan Mode-lite、Subagent-lite；
- 明确不支持：OS 沙箱、MCP 生产级能力、Subagent parallel/chain、Plan Mode full；
- 生成物目录结构示例；
- 两条启动命令：
  ```bash
  cd <project>
  pi install .
  pi
  ```
- 基线：Pi >= 0.84.1；
- 验证命令：
  ```bash
  npm run check
  cd runtime && npm test
  npm run benchmark
  npm run test:e2e
  ```
- 指向 `docs/未实现功能.md`，并说明该文件本地不提交。

- [ ] **Step 2: 更新生成物 README 模板**

`templates/project/README.md` 必须：

- 删除 `@pi-agent-builder/runtime` 依赖说明；
- 说明 `pi install . && pi`；
- 说明能力由 `templates/generated/` 在生成时叠加；
- 指向 `USER_MANUAL.md`；
- 提到用户资源目录：`./skills/`、`./agents/`、`mcp.json`；
- 去掉对旧 `PLUGIN_GUIDE.md` 的引用。

- [ ] **Step 3: Commit**

```bash
git add README.md templates/project/README.md
git commit -m "docs: update readme for four capability scope"
```

---

### Task 7: 更新生成器指南

**Files:**
- Modify: `templates/GENERATOR_GUIDE.md`

- [ ] **Step 1: 重写内容**

完整内容：

```markdown
# Runtime Generator Guide（宿主侧）

`@pi-agent-builder/runtime` 只作为宿主侧 generator / 快照工具使用。

## 可用 generator

| Generator | 输出 |
|---|---|
| mcpGenerator | extensions/mcp.ts、extensions/mcp-core.ts、mcp.example.json |
| skillsGenerator | skills/README.md、skills/_example/SKILL.md |
| subagentGenerator | extensions/subagent.ts、extensions/subagent-core.ts、agents/README.md、agents/_example.md |
| planModeGenerator | extensions/plan-mode.ts、extensions/plan-mode-core.ts |

## 快照验证

```bash
npm run verify:templates
```

该命令验证 generator 输出与 `templates/generated/` 完全一致。`templates/generated/` 是安装分发时使用的权威来源，runtime generator 是宿主侧编程接口和快照守护工具。

## 约束

- 生成物不得 import `@pi-agent-builder/runtime`；
- 生成物不得使用 `@sinclair/typebox`；
- generator 与 `templates/generated/` 必须保持一致；
- 只生成四个目标能力，不生成 sandbox。
```

- [ ] **Step 2: Commit**

```bash
git add templates/GENERATOR_GUIDE.md
git commit -m "docs(templates): rewrite generator guide"
```

---

### Task 8: 更新能力矩阵

**Files:**
- Modify: `docs/capability-matrix/capabilities.yaml`
- Modify: `docs/capability-matrix.md`

- [ ] **Step 1: 更新 YAML**

删除或标记为 `not-started`：

- `sandbox-multi-isolation`
- `sandbox-os`
- `isolation-local`（改为 Subagent 内部基础设施描述）

更新四个目标能力：

- MCP：`mcp-stdio`、`mcp-http`、`mcp-dynamic-tools` 状态改为 `partial` 或 `done`；
- Skill：`skill-discover`、`skill-use` 改为 Pi 原生方案；
- Subagent：`subagent-single` 状态改为 `partial`，`subagent-chain`、`subagent-parallel` 保持 `planned`；
- Plan Mode：`plan-readonly`、`plan-toggle` 状态改为 `partial`，`plan-steps` 改为 `partial`。

- [ ] **Step 2: 重新生成矩阵**

Run:

```bash
npm run generate:capability-matrix
```

Expected: 更新 `docs/capability-matrix.md`。

- [ ] **Step 3: Commit**

```bash
git add docs/capability-matrix.md docs/capability-matrix/capabilities.yaml
git commit -m "docs: update capability matrix for four capability scope"
```

---

### Task 9: 更新 `任务进程.md`

**Files:**
- Modify: `任务进程.md`

- [ ] **Step 1: 更新状态**

把「已完成 / 进行中 / 待办」与四能力收敛后的实现状态对齐，并记录：

- 旧插件代码已删除；
- sandbox 已删除；
- 四个能力实现状态；
- benchmark / E2E 状态；
- `docs/未实现功能.md` 本地记录；
- 下一阶段计划。

- [ ] **Step 2: Commit**

```bash
git add 任务进程.md
git commit -m "docs: sync task progress with four capability scope"
```

---

### Task 10: Phase 6 完成验证

- [ ] **Step 1: 检查文档一致性**

Run:

```bash
grep -rn "sandboxGenerator\|createIsolationSandbox\|@sinclair/typebox\|PluginRegistry" \
  PROTOCOL.md AGENTS.md SKILL.md README.md templates/GENERATOR_GUIDE.md \
  docs/capability-matrix.md 任务进程.md || true
```

Expected: 无输出。

- [ ] **Step 2: 运行全量验证**

Run:

```bash
npm run check
cd runtime && npm test
cd ..
npm run benchmark
npm run test:e2e
```

Expected: 全部通过，或真实外部依赖测试明确标记 skipped。

- [ ] **Step 3: Commit 修复项（如有）**

```bash
git add -A
git commit -m "chore: phase 6 verification fixes"
```

---

## Phase 6 完成标准

- [ ] `.gitignore` 包含 `docs/未实现功能.md`
- [ ] `docs/未实现功能.md` 本地存在且不进入 git
- [ ] `PROTOCOL.md`、`AGENTS.md`、`SKILL.md` 只描述四能力
- [ ] `README.md` 与当前能力一致
- [ ] `templates/GENERATOR_GUIDE.md` 只描述 generator / 快照
- [ ] 能力矩阵无 sandbox 独立能力
- [ ] `任务进程.md` 同步
- [ ] 文档中无 `@sinclair/typebox`、`PluginRegistry`、`sandboxGenerator` 旧引用
