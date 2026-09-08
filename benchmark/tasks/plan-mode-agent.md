# plan-mode-agent
- 目标：做一个支持只读规划模式的 agent。
- 输入：用户切换 plan mode，或 agent 尝试写文件/执行危险命令。
- 输出：plan mode 下写工具被禁用，危险 bash 被阻止。
- 能力层：L5（Plan Mode）。
- 参考：`references/capabilities/L5-advanced.md`、`templates/extensions/plan-mode.ts`。
- 成功标准（eval）：
  - `isToolDisabled("write", new Set(["write"]))` 返回 true；
  - `isBashCommandAllowed("cat a.txt", new Set(["cat"]))` 返回 true；
  - `isBashCommandAllowed("rm -rf /tmp/x", new Set(["cat"]))` 返回 false。
