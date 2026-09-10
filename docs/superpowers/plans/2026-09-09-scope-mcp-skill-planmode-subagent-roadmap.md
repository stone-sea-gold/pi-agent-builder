# 四能力收敛 — 实施路线图

> 关联设计：`docs/superpowers/specs/2026-09-09-scope-mcp-skill-planmode-subagent-design.md`

本路线图把设计拆成 7 个可独立执行、可独立验证的阶段计划。每个阶段计划都以 `docs/superpowers/plans/` 下独立文件交付，按顺序执行。

## 阶段与顺序

| # | 计划文件（按序创建） | 目标 | 依赖 |
|---|---|---|---|
| 0 | `2026-09-09-phase-0-runtime-cleanup-base-template-typebox.md` | 删除旧插件代码；建立 `runtime/src/subagent/`；建立 `templates/project/` + `templates/generated/`；TypeBox 迁移到 `typebox`；恢复全量编译与测试 | 无 |
| 1 | `2026-09-09-phase-1-skill-native.md` | 实现 SK-Native：`./skills/`、`package.json` manifest、示例、E2E | Phase 0 |
| 2 | `2026-09-09-phase-2-subagent-official-lite.md` | 实现 SA2-official-lite：`./agents/`、`run_subagent`、单任务、JSON 事件解析 | Phase 0 |
| 3 | `2026-09-09-phase-3-plan-mode-official-lite.md` | 实现 PM-Official-lite：`/plan`、`/todos`、bash allowlist、`[DONE:n]` | Phase 0 |
| 4 | `2026-09-09-phase-4-mcp-lite.md` | 实现 MCP-lite：`mcp.json`、stdio + HTTP/SSE、工具注册与调用 | Phase 0 |
| 5 | `2026-09-09-phase-5-benchmark-e2e.md` | 改造 benchmark 为任务驱动；新增真实 E2E | Phase 1-4 |
| 6 | `2026-09-09-phase-6-docs-and-window.md` | 更新协议/README/能力矩阵/任务进程；创建 `docs/未实现功能.md` 并加入 `.gitignore` | Phase 0-5 |

## 执行约定

- 每个阶段单独提交，阶段结束时全量跑通验证；
- 未通过验证的阶段不得进入下一阶段；
- 所有阶段只修改设计文档允许的范围；
- 实现时优先参考 Pi 官方示例：
  - subagent：`node_modules/@earendil-works/pi-coding-agent/examples/extensions/subagent/`
  - plan-mode：`node_modules/@earendil-works/pi-coding-agent/examples/extensions/plan-mode/`
  - skills：`node_modules/@earendil-works/pi-coding-agent/docs/skills.md`

## 最终验收

按设计文档「15. 验收标准」逐项通过，并满足：

- `npm run check` 通过
- `cd runtime && npm test` 通过
- `npm run benchmark` 通过
- `npm run test:e2e` 通过（真实 DeepSeek `deepseek-v4-flash`）
- 生成物不 import `@pi-agent-builder/runtime`
- 生成物不 import `@sinclair/typebox`
