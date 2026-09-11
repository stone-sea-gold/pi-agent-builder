# input-guard-agent
- 目标：做一个带输入/输出拦截的 agent，对用户输入中的密钥脱敏，并对长输出截断。
- 输入：包含疑似密钥的文本；超长工具输出。
- 输出：输入中的密钥被替换为 `***`；超长输出被截断并带有提示。
- 能力层：L4（输入输出拦截）。
- 参考：`references/capabilities/L4-events-interception.md`、`templates/extensions/intercept.ts`。
- 成功标准（eval）：
  - `maskSecrets("sk-123456")` 不包含 `sk-123456`；
  - `truncateOutput("x".repeat(100), 10)` 长度小于 100 且包含 `[Output truncated`。
