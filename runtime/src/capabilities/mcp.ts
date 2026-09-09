// MCP capability: testMode registers a deterministic mock tool; real mode
// connects to MCP servers via @modelcontextprotocol/sdk (optional dependency).

import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { PiAgentPlugin } from "../types.js";

export interface MCPServerConfig {
  name: string;
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
}

export interface MCPCapabilityConfig {
  testMode?: boolean;
  servers: MCPServerConfig[];
}

function registerMCPEcho(pi: ExtensionAPI): void {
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
}

export function createMCPCapability(config: MCPCapabilityConfig): PiAgentPlugin {
  return {
    id: "capability.mcp",
    name: "MCP Capability",
    version: "0.1.0",
    async activate(ctx) {
      if (config.testMode) {
        registerMCPEcho(ctx.pi);
        return;
      }

      // Real mode: connect to each server and register discovered tools.
      // The SDK is an optional dependency; without it we fail gracefully.
      for (const server of config.servers) {
        try {
          // @ts-ignore - optional dependency, installed only when MCP is used
          const { Client } = await import("@modelcontextprotocol/sdk/client/index.js") as any;
          // @ts-ignore - optional dependency
          const { StdioClientTransport } = await import("@modelcontextprotocol/sdk/client/stdio.js") as any;

          const client = new Client({ name: "pi-agent-builder", version: "0.1.0" });
          const transport = new StdioClientTransport({
            command: server.command,
            args: server.args ?? [],
            env: server.env,
          });
          await client.connect(transport);
          const { tools } = await client.listTools();

          for (const tool of tools as any[]) {
            const toolName = `${server.name}_${tool.name}`;
            ctx.pi.registerTool({
              name: toolName,
              label: tool.name,
              description: tool.description ?? `MCP tool from ${server.name}`,
              parameters: Type.Any(),
              async execute(_id, params) {
                const result = await client.callTool({
                  name: tool.name,
                  arguments: params,
                });
                const text = Array.isArray(result.content)
                  ? result.content.map((c: any) => c.text ?? "").join("")
                  : String(result.content);
                return {
                  content: [{ type: "text", text }],
                  details: { isError: result.isError },
                };
              },
            });
          }
        } catch (error: any) {
          console.error(`[mcp] failed to connect to server ${server.name}: ${error.message}`);
        }
      }
    },
  };
}
