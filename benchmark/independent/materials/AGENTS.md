# AGENTS.md

你是本仓库中的编程 agent。本项目的目标是：根据用户需求生成一个可运行的 Pi 扩展 agent。

## 请先阅读

- `PROTOCOL.md` —— 核心协议，所有 agent 通用
- `references/pi-extension-api.md` —— Pi 扩展 API 总览
- `references/capabilities/L1-core-tools.md` —— 基础工具模式

## 执行流程

1. **澄清**：先了解用户要构建什么 agent；
2. **生成**：阅读相关 `references/capabilities/`，从 `templates/` 复制基础结构，生成到目标目录；
3. **L5 能力**：如果用户需要 MCP / Sub-agent / Skills / Plan Mode / Sandbox，调用 `runtime` 中的对应 generator 生成自包含代码；
4. **手册**：生成完整 `USER_MANUAL.md`，覆盖所有工具和命令；
5. **验证**：运行 `npx tsc --noEmit`、`npx tsx eval/run-eval.ts` 和 `npm run check:manual`；
6. **迭代**：根据反馈做最小修改，并同步更新手册。

## 重要约束

- 不要发明 Pi API，所有代码模式以 `references/` 或 runtime generator 为准；
- 生成物必须包含 `eval/`；
- 生成物必须包含 `USER_MANUAL.md`；
- 生成物**不得 import `@pi-agent-builder/runtime`**；
- 修改工具/命令后必须同步更新 `USER_MANUAL.md`；
- 如果需求涉及权限、拦截、sub-agents、MCP、sandbox、plan mode，阅读对应的 L4/L5 参考文件。
