# 通用 Agent 适配

本文件是 `pi-agent-builder` 的通用入口，适用于任何能阅读 Markdown 的编程 agent。

## 使用方法

1. 将 `PROTOCOL.md` 的内容作为系统指令或项目指令提供给 agent；
2. 确保 agent 可以访问 `references/` 和 `templates/`；
3. 要求 agent 严格按四阶段协议执行；
4. 生成物必须通过 `npx tsc --noEmit` 和 `npx tsx eval/run-eval.ts`。

## 最小指令模板

```text
请阅读 PROTOCOL.md，并按照其中的四阶段协议帮助用户构建一个 Pi 扩展 agent。
生成时必须参考 references/ 和 templates/，不要发明 API。
```
