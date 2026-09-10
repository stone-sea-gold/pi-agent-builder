# MCP capability

启用本能力时：

1. 复制 `extensions/mcp.ts` 和 `extensions/mcp-core.ts` 到生成物 `extensions/`；
2. 复制 `mcp.example.json` 为生成物根目录 `mcp.json`（按需修改）；
3. 合并 `package.fragment.json` 中的 `@modelcontextprotocol/sdk` 依赖；
4. 在 `extensions/agent.ts` 中：

```ts
import { registerMCP } from "./mcp";

export default async function (pi: ExtensionAPI) {
  await registerMCP(pi);
}
```

支持：

- `transport: "stdio"`：本地 MCP server；
- `transport: "http"`：Streamable HTTP MCP server；
- `transport: "sse"`：SSE MCP server；
- `${ENV_VAR}` 环境变量展开；
- 连接超时、调用超时、输出截断。

不支持：

- OAuth / 动态认证；
- MCP resources / prompts；
- 图片 / 资源 / 结构化内容；
- 复杂 JSON Schema → TypeBox 转换；
- 自动重连、健康检查、限流。
