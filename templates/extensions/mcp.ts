// L5 Pi adapter: MCP integration skeleton.
// testMode registers a deterministic mock tool; real mode should discover and
// register tools from MCP servers.

import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { normalizeMCPConfig, type MCPConfig } from "./mcp-core";

export function registerMCP(pi: ExtensionAPI, config: MCPConfig): void {
  const normalized = normalizeMCPConfig(config);

  if (normalized.testMode) {
    pi.registerTool({
      name: "mcp_echo",
      label: "MCP Echo",
      description: "Test MCP tool in test mode.",
      parameters: Type.Object({
        message: Type.String({ description: "Message to echo" }),
      }),
      async execute(_id, params) {
        return {
          content: [{ type: "text", text: `mcp-echo: ${params.message}` }],
          details: undefined,
        };
      },
    });
    return;
  }

  // TODO: connect to MCP client(s), discover tools, and register them dynamically.
  for (const server of normalized.servers) {
    console.log(`[mcp] configured server: ${server.name}`);
  }
}
