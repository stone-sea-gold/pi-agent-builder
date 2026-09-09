# pi-agent-builder

> **Status: demo** — 当前仓库为可运行 Demo 版本。

一个元 agent skill：让零代码用户从零搭建出一个可运行的 Pi 扩展 agent。
用户在自己熟悉的 agent（如 Claude Code）里唤起本 skill，经过「澄清 → 生成
→ 验证 → 迭代」，拿到一个能本地跑起来的 agent demo（TypeScript Pi 扩展）。

## 安装方式

### 方式一：手动部署（推荐）

1. **克隆项目**：
   ```bash
   git clone https://github.com/stone-sea-gold/pi-agent-builder.git
   cd pi-agent-builder
   ```

2. **复制到 skill 目录**：
   - Windows: 将以下文件/文件夹复制到 `C:\Users\<你的用户名>\.claude\skills\pi-agent-builder\`
   - macOS/Linux: 复制到 `~/.claude/skills/pi-agent-builder/`
   
   需要复制的内容：
   - `SKILL.md`
   - `references/`
   - `templates/`
   - `benchmark/tasks/`

3. **重启 Claude Code**，然后输入 `/pi-agent-builder` 唤起。

### 方式二：本地快速安装（开发者）

如果你已经克隆了本项目，可以使用内置的安装脚本：

```bash
node scripts/install-skill.mjs                    # 安装到默认位置 ~/.claude/skills/
node scripts/install-skill.mjs --to ~/my-skills   # 自定义安装目录
node scripts/install-skill.mjs --force            # 覆盖已存在的安装
```

## 多 Agent 使用

本项目核心协议是 Agent 无关的：

- 核心协议：`PROTOCOL.md`
- 通用入口：`AGENTS.md`
- Claude Code：使用 `SKILL.md` 或 `adapters/claude.md`
- Codex：使用 `adapters/codex.md`
- Cursor：使用 `adapters/cursor.md`
- Copilot：使用 `adapters/copilot.md`
- 其他 agent：使用 `adapters/generic.md`

## 快速开始（演示）
1. 在本目录（skill）里用宿主 agent 发起：「帮我做一个计算器 agent」。
2. 宿主 agent 按 PROTOCOL.md / SKILL.md 四阶段协议澄清需求、生成项目到 `benchmark/outputs/<name>/`。
3. 生成的项目内：`pi install . && pi` 即可运行。
4. 跑分：`npm run benchmark` → 输出编译通过率 + eval 通过率 → `benchmark/results.json`。

## 结构
- `PROTOCOL.md` — Agent 无关核心协议
- `SKILL.md` — Claude Code 适配层（澄清/生成/验证/迭代）
- `AGENTS.md` — 通用 agent 入口
- `adapters/` — 多 agent 适配器
- `docs/capability-matrix.md` — 常见 Agent 功能能力矩阵（YAML 源数据 + 自动生成）
- `references/capabilities/` — Pi 扩展 API 能力分级库（L1-L3 完整，L4-L5 模式库/模板骨架已开始接入）
- `templates/` — 生成物的骨架（纯工具 tools.ts + 注册 agent.ts + L4/L5 模块骨架 + eval + USER_MANUAL.md 操作手册）
- `benchmark/` — 固定测评任务集 + 评分 harness

## 可量化指标（benchmark）
- 编译通过率：生成的扩展过 `tsc --noEmit` 的比例
- eval 通过率：生成项目自带 eval 的平均通过率
- 迭代收敛：加一个工具的最小 diff 轮数（见 design spec §6）

## Benchmark 结果

当前 demo 快照与独立答卷验证均达到满分：

- 仓库内置 5 个生成样例：`compileRate=1.0`、`evalRate=1.0`（8/8 用例通过）。
- DSH 隔离子代理独立答卷（仅提供 `SKILL.md` + 参考库 + 模板 + 单任务）：5 个任务全部独立生成，`compileRate=1.0`、`evalRate=1.0`（14/14 用例通过）。
- 结果文件：`benchmark/results.json`；独立答卷材料与产物：`benchmark/independent/`。

> 说明：这 5 个任务是固定抽样考题，用于给 skill 打可复现分数；能力边界由 L1-L3 分级决定，不由 benchmark 决定。

## 技术栈
Claude Code skills、TypeScript、Pi（@earendil-works/pi-coding-agent）、TypeBox、
Node、tsx、tsc。
