# pi-agent-builder

> **Status: demo** — 当前仓库为可运行 Demo 版本。

一个元 agent skill：让用户通过自己熟悉的 agent（Claude Code / Codex / DSH）从零搭建出一个可运行的 Pi 扩展 agent。
交付物是一个本地可运行的 Pi 扩展项目（TypeScript），支持四项目标能力：

- **MCP-lite**：本地 stdio + 远程 HTTP/SSE MCP server
- **Pi 原生 Skills**：`./skills/` 目录自动发现
- **Subagent**：`./agents/*.md` + 单任务委派
- **Plan Mode**：只读规划、bash allowlist、`[DONE:n]` 跟踪

本项目已移除 OS 沙箱化能力。

## 安装方式

### 方式一：手动部署（推荐）

1. **克隆项目**：

   ```bash
   git clone https://github.com/stone-sea-gold/pi-agent-builder.git
   cd pi-agent-builder
   ```

2. **复制到 skill 目录**：

   - Windows: `C:\Users\<你的用户名>\.claude\skills\pi-agent-builder\`
   - macOS/Linux: `~/.claude/skills/pi-agent-builder/`

   需要复制的内容：

   ```text
   SKILL.md
   PROTOCOL.md
   AGENTS.md
   adapters/
   references/
   templates/
   benchmark/tasks/
   ```

3. **重启 Claude Code**，然后输入 `/pi-agent-builder` 唤起。

### 方式二：本地快速安装（开发者）

```bash
node scripts/install-skill.mjs                    # 安装到默认位置 ~/.claude/skills/
node scripts/install-skill.mjs --to ~/my-skills   # 自定义安装目录
node scripts/install-skill.mjs --force            # 覆盖已存在的安装
```

## 多 Agent 使用

- 核心协议：`PROTOCOL.md`
- 通用入口：`AGENTS.md`
- Claude Code：`SKILL.md`
- Codex / Cursor / Copilot / 其他：`adapters/`

## 快速开始（演示）

1. 在宿主 agent 里发起：「帮我做一个计算器 agent」。
2. 宿主 agent 按四阶段协议澄清需求、生成项目到目标目录。
3. 生成的项目内：

   ```bash
   pi install .
   pi
   ```

4. 跑分：

   ```bash
   npm run benchmark
   npm run test:e2e
   ```

## 结构

```text
PROTOCOL.md / AGENTS.md / SKILL.md   # 控制协议与入口
adapters/                            # 多 agent 适配器
references/                          # Pi API 与能力参考
templates/project/                   # 生成物基础骨架
templates/generated/                 # 四项目标能力的最终自包含模板
runtime/                             # 宿主侧 generator / Subagent 基础设施
benchmark/                           # 任务驱动 benchmark + 真实 E2E
docs/capability-matrix.md            # 能力矩阵
```

## 基线

- Pi：`>= 0.84.1`
- TypeBox：Pi 自带 `typebox`
- 生成物不得 import `@pi-agent-builder/runtime`

## 验证命令

```bash
npm run check
cd runtime && npm test
npm run test:modules
npm run check:manual
npm run benchmark
npm run test:e2e
```

## 技术栈

TypeScript、Pi `@earendil-works/pi-coding-agent`、`typebox`、MCP SDK、Node `node:test`、`tsx`、`tsc`。
