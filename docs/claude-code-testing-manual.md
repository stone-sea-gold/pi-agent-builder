# 通过 Claude Code 接入 pi-agent-builder 并测试性能 — 操作手册

> 适用场景：你想在真实 Claude Code 环境中调用本项目，生成一个定制化 Pi 扩展 agent，并对项目的生成能力/编译/eval/运行性能进行测试。

---

## 1. 前置条件

| 依赖 | 要求 |
|---|---|
| Node.js | `>= 22.19`（当前 `@earendil-works/pi-coding-agent` 锁定版本要求） |
| npm | 正常可用 |
| Claude Code | 已安装并能启动交互式会话 |
| Pi CLI | 建议全局安装：`npm install -g @earendil-works/pi-coding-agent`；或使用仓库内 `npx pi` |
| 本仓库 | 已克隆到本地 |

## 2. 安装本项目到 Claude Code

### 方式 A：使用安装脚本（推荐）

```bash
cd pi-agent-builder

# 安装依赖
npm install

# 安装到 Claude Code 默认 skill 目录
node scripts/install-skill.mjs

# 如果之前装过，需要覆盖：
node scripts/install-skill.mjs --force

# 自定义安装目录
node scripts/install-skill.mjs --to ~/my-skills
```

安装脚本现在会复制：

- `SKILL.md`
- `PROTOCOL.md`
- `AGENTS.md`
- `adapters/`
- `references/`
- `templates/`
- `benchmark/tasks/`

### 方式 B：手动复制

把以下内容复制到 `~/.claude/skills/pi-agent-builder/`：

```text
SKILL.md
PROTOCOL.md
AGENTS.md
adapters/
references/
templates/
benchmark/tasks/
```

然后重启 Claude Code，或执行 skill 刷新。

## 3. 在 Claude Code 中调用

### 3.1 确认 skill 已加载

在 Claude Code 中询问：

```text
是否已经加载 pi-agent-builder skill？
```

或直接输入：

```text
/pi-agent-builder
```

如果无法识别，可以改为：

```text
请先阅读 PROTOCOL.md，然后按照其中的四阶段协议帮助我构建一个 Pi 扩展 agent。
```

### 3.2 发起生成请求

示例：

```text
帮我做一个计算器 agent。
```

或更具体的性能测试任务：

```text
请按 pi-agent-builder 的流程，生成一个带权限门禁的 agent，并放到 benchmark/outputs/permission-gate-test/。
```

Claude Code 会按以下流程工作：

1. **Phase 1 Clarify**：向你提出最多 4 个问题；
2. **Phase 2 Generate**：阅读 `references/`，从 `templates/` 复制骨架，生成项目；
3. **Phase 3 Verify**：运行 `npx tsc --noEmit` 和 `npx tsx eval/run-eval.ts`；
4. **Phase 4 Iterate**：根据你的反馈做最小修改。

## 4. 生成一个真实 agent 的推荐步骤

### 4.1 选择测试场景

建议先从 L1/L2 的稳定场景开始：

- `calculator-agent`
- `todo-agent`
- `weather-agent`

再测试 L4：

- `permission-gate-agent`
- `tool-override-agent`

L5 当前是骨架，可测模块级 eval，但真实 subagent/MCP/sandbox 尚未完全接入。

### 4.2 让 Claude Code 生成到指定目录

建议明确指定输出目录，方便后续批量测试：

```text
请生成一个 calculator agent，输出到 benchmark/outputs/calculator-performance-test/。
生成后必须运行 npx tsc --noEmit 和 npx tsx eval/run-eval.ts。
```

### 4.3 人工检查生成物

生成后检查：

```text
benchmark/outputs/calculator-performance-test/
├── extensions/
│   ├── tools.ts
│   └── agent.ts
├── eval/
│   ├── cases.json
│   └── run-eval.ts
├── package.json
└── tsconfig.json
```

## 5. 性能测试方法

### 5.1 编译通过率测试

```bash
cd benchmark/outputs/<生成的agent目录>
npx tsc --noEmit
echo $?
```

返回 `0` 表示编译通过。

### 5.2 Eval 通过率测试

```bash
npx tsx eval/run-eval.ts
```

输出末尾应包含：

```text
x/y passed
```

且退出码为 `0` 表示全部通过。

### 5.3 一键 benchmark（仓库内置任务）

```bash
cd pi-agent-builder
npm run benchmark
```

它会扫描 `benchmark/outputs/` 下所有已生成项目，汇总：

- compileRate
- evalRate

并写入 `benchmark/results.json`。

### 5.4 计时测试

```bash
# 生成阶段计时（人工在 Claude Code 中记录开始/结束时间）
# 编译计时
time npx tsc --noEmit

# Eval 计时
time npx tsx eval/run-eval.ts

# 启动 Pi 交互式冒烟测试
time pi -e extensions/agent.ts --help
```

### 5.5 多轮生成稳定性测试

建议准备 5 个相同或相似任务，分别让 Claude Code 生成，然后统计：

| 指标 | 计算方式 |
|---|---|
| 生成成功率 | 成功生成并落盘的项目数 / 总请求数 |
| 编译通过率 | `tsc --noEmit` 通过数 / 生成项目数 |
| Eval 通过率 | eval 全过项目数 / 可运行项目数 |
| 平均迭代轮数 | 从首次生成到 eval 全过所需的修改轮数 |

## 6. 需要注意的问题

### 6.1 当前仓库有未提交的新改动

如果你之前已经安装过 skill，请务必重新安装并覆盖：

```bash
node scripts/install-skill.mjs --force
```

否则 Claude Code 可能加载旧版 `SKILL.md`，缺少 L4/L5 参考和模板。

### 6.2 L5 模块目前是骨架

- `subagent.ts` 默认 `testMode` 返回 mock 结果；
- `mcp.ts` 只注册 mock 工具；
- `sandbox.ts` 只做配置展示；
- `plan-mode.ts` 已具备核心拦截逻辑，但状态切换仍是骨架。

因此测试 L5 时应关注：

- 模块是否生成；
- 是否编译通过；
- 核心纯逻辑 eval 是否通过；
- 暂时不要期待真实子进程/MCP/沙箱完整可用。

### 6.3 确保 Node/Pi 版本一致

当前 `package.json` 锁定：

```json
"@earendil-works/pi-coding-agent": "0.84.1",
"typescript": "7.0.2"
```

如果使用其他版本，可能出现 API 签名不一致导致的编译失败。

### 6.4 Claude Code 可能加载会话内旧版 skill

如果当前会话已经加载过旧版 `pi-agent-builder` skill，需要重启 Claude Code 或重新加载 skill，才能读取仓库最新文件。

### 6.5 生成目录必须存在

Claude Code 生成时可能不会自动创建深层目录。建议先在仓库中创建：

```bash
mkdir -p benchmark/outputs
```

### 6.6 网络与外部依赖

- `npm install` 需要能访问 npm registry；
- 如果测试 MCP/sandbox，需要额外安装相关依赖；
- 当前项目默认不依赖外部 API，离线也可运行大部分测试。

### 6.7 不要直接在生产环境运行未经验证的生成物

生成的 agent 可能包含自定义工具或权限逻辑，建议先在隔离目录中测试，再决定是否安装到全局 Pi 环境。

## 7. 推荐测试流程模板

```bash
# 1. 安装依赖
npm install

# 2. 安装/刷新 skill
node scripts/install-skill.mjs --force

# 3. 启动 Claude Code，让它生成测试 agent
#    示例：生成 calculator agent 到 benchmark/outputs/calculator-performance-test/

# 4. 验证
cd benchmark/outputs/calculator-performance-test
npx tsc --noEmit
npx tsx eval/run-eval.ts

# 5. 跑仓库 benchmark
cd ../..
npm run benchmark
```

## 8. 结果记录建议

每次测试后，建议记录：

```text
日期：
测试模型：
Claude Code 版本：
任务：
是否首次生成成功：
编译是否通过：
Eval 是否通过：
迭代轮数：
生成耗时：
编译耗时：
Eval 耗时：
备注：
```

这样可以形成可对比的性能基线。
