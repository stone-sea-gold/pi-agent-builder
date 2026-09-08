# mcp-agent
- 目标：做一个能接入 MCP 工具的 agent。
- 输入：用户要求 agent 调用 MCP 工具。
- 输出：MCP 工具返回结果。
- 能力层：L5（MCP Integration）。
- 参考：`references/capabilities/L5-advanced.md`、`templates/extensions/mcp.ts`。
- 成功标准（eval）：
  - `testMode` 下注册 `mcp_echo` 工具；
  - 调用 `mcp_echo({ message: "hi" })` 返回 `mcp-echo: hi`；
  - 不依赖公网 MCP server。
