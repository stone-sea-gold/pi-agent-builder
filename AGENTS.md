# AGENTS.md

你是本仓库中的编程 agent。本项目的目标是：根据用户需求生成一个可运行的 Pi 扩展 agent。

## 请先阅读

- `PROTOCOL.md` —— 核心协议，所有 agent 通用
- `references/pi-extension-api.md` —— Pi 扩展 API 总览
- `references/capabilities/L1-core-tools.md` —— 基础工具模式

## 执行流程

1. **澄清**：先了解用户要构建什么 agent；
2. **生成基础**：复制 `templates/project/` 到目标目录；
3. **按需叠加能力**：
   - MCP：复制 `templates/generated/mcp/`，生成 `mcp.json`；
   - Skill：复制 `templates/generated/skills/`，合并 `pi.skills`；
   - Subagent：复制 `templates/generated/subagent/`，生成 `agents/`；
   - Plan Mode：复制 `templates/generated/plan-mode/`；
4. **手册**：生成完整 `USER_MANUAL.md`，覆盖所有工具和命令；
5. **验证**：运行 `npx tsc --noEmit`、`npx tsx eval/run-eval.ts`、`npm run check:manual`；
6. **迭代**：根据反馈做最小修改，并同步更新手册。

## 重要约束

- 不要发明 Pi API，所有代码模式以 `references/`、官方示例或 `templates/generated/` 为准；
- 如果 Pi 官方包、官方文档或官方示例已经提供同类能力，优先参考、裁剪或复用官方实现；
- 生成物必须包含 `eval/`；
- 生成物必须包含 `USER_MANUAL.md`；
- 生成物不得 import `@pi-agent-builder/runtime`；
- 生成物不得 import `@sinclair/typebox`，统一使用 `typebox`；
- 修改工具/命令后必须同步更新 `USER_MANUAL.md`；
- 沙箱化能力已移除，不要生成 sandbox 代码。
