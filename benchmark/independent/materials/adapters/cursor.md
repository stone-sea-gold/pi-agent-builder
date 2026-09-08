# Cursor 适配

本文件是 `pi-agent-builder` 的 Cursor 入口。

Cursor 支持项目级规则和 Agent 模式，建议：

1. 将 `AGENTS.md` 或本文件加入项目上下文；
2. 让 Cursor 阅读 `PROTOCOL.md`；
3. 按四阶段协议执行；
4. 生成时严格参考 `references/` 和 `templates/`；
5. 验证：`npx tsc --noEmit` + `npx tsx eval/run-eval.ts`。
