# pi-agent-builder

一个元 agent skill：让零代码用户从零搭建出一个可运行的 Pi 扩展 agent。
用户在自己熟悉的 agent（如 Claude Code）里唤起本 skill，经过「澄清 → 生成
→ 验证 → 迭代」，拿到一个能本地跑起来的 agent demo（TypeScript Pi 扩展）。

## 快速开始（演示）
1. 在本目录（skill）里用宿主 agent 发起：「帮我做一个计算器 agent」。
2. 宿主 agent 按 SKILL.md 四阶段协议澄清需求、生成项目到 `benchmark/outputs/<name>/`。
3. 生成的项目内：`pi install . && pi` 即可运行。
4. 跑分：`npm run benchmark` → 输出编译通过率 + eval 通过率 → `benchmark/results.json`。

## 结构
- `SKILL.md` — 元 agent 协议（澄清/生成/验证/迭代）
- `references/capabilities/` — Pi 扩展 API 能力分级库（L1-L3 完整，L4-L5 预留）
- `templates/` — 生成物的骨架（纯工具 tools.ts + 注册 agent.ts + eval）
- `benchmark/` — 固定测评任务集 + 评分 harness

## 可量化指标（benchmark）
- 编译通过率：生成的扩展过 `tsc --noEmit` 的比例
- eval 通过率：生成项目自带 eval 的平均通过率
- 迭代收敛：加一个工具的最小 diff 轮数（见 design spec §6）

## 技术栈
Claude Code skills、TypeScript、Pi（@earendil-works/pi-coding-agent）、TypeBox、
Node、tsx、tsc。
