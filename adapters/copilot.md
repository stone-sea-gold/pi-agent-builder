# GitHub Copilot 适配

本文件是 `pi-agent-builder` 的 Copilot 入口。

Copilot 适合在编辑器中逐步协助生成代码。建议：

1. 先阅读 `PROTOCOL.md`；
2. 让 Copilot 按四阶段协议输出生成计划；
3. 从 `templates/` 复制骨架；
4. 使用 `references/` 中的模式填充代码；
5. 最后运行类型检查和 eval。

注意：Copilot 的自动补全不一定能完整执行多阶段协议，建议由用户主导流程，Copilot 负责具体代码生成。
