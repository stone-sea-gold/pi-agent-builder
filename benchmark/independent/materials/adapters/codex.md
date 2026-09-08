# Codex 适配

本文件是 `pi-agent-builder` 的 Codex 入口。

Codex 不需要 Claude Code Skill frontmatter，直接按以下方式使用：

1. 阅读 `PROTOCOL.md`；
2. 按四阶段协议与用户澄清需求；
3. 阅读 `references/` 和 `templates/`；
4. 生成到目标目录；
5. 运行 `npx tsc --noEmit` 与 `npx tsx eval/run-eval.ts` 验证。

你也可以把 `AGENTS.md` 放在项目根目录，让 Codex 自动读取。
