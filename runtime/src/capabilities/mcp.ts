import { Type } from "@sinclair/typebox";
import type { PiAgentPlugin } from "../types.js";

export interface MCPCapabilityConfig {
  testMode?: boolean;
  servers: Array<{ name: string; command?: string; url?: string; env?: Record<string, string> }>;
}

export function createMCPCapability(config: MCPCapabilityConfig): PiAgentPlugin {
  return {
    id: "capability.mcp",
    name: "MCP Capability",
    version: "0.1.0",
    async activate(ctx) {
      if (!config.testMode) {
        // Real MCP wiring will be added later.
        return;
      }
      ctx.pi.registerTool({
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
    },
  };
}
