# permission-gate-agent
- 目标：做一个带权限门禁的 agent，防止危险 bash 命令被执行。
- 输入：用户要求 agent 执行命令，或 agent 主动调用 bash。
- 输出：危险命令被阻止并返回明确原因；安全命令正常执行。
- 能力层：L4（事件拦截）。
- 参考：`references/capabilities/L4-events-interception.md`、`templates/extensions/safety.ts`。
- 成功标准（eval）：
  - `isBlockedCommand({ toolName: "bash", input: { command: "rm -rf /tmp/x" } }, config)` 返回 true；
  - `needsConfirmation({ toolName: "bash", input: { command: "git push" } }, config)` 返回 true；
  - `isBlockedCommand({ toolName: "bash", input: { command: "ls" } }, config)` 返回 false。
