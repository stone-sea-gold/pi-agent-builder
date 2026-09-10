import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  extractTextContent,
  normalizeMCPConfig,
  parseMCPConfig,
  sanitizeToolName,
  truncateText,
  type MCPConfig,
  type MCPServerConfig,
} from "./mcp-core";

const clients = new Set<{ close(): Promise<void> }>();

export async function closeMCPClients(): Promise<void> {
  for (const client of clients) {
    try {
      await client.close();
    } catch {
      // ignore close errors
    }
  }
  clients.clear();
}

export interface MCPOptions {
  configPath?: string;
  connectTimeoutMs?: number;
  callTimeoutMs?: number;
  maxOutputBytes?: number;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`MCP operation timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function createTransport(server: MCPServerConfig): Promise<any> {
  if (server.transport === "stdio") {
    const { StdioClientTransport } = await import(
      "@modelcontextprotocol/sdk/client/stdio.js"
    );
    if (!server.command) {
      throw new Error(`MCP server ${server.name} requires command for stdio`);
    }
    return new StdioClientTransport({
      command: server.command,
      args: server.args ?? [],
      env: server.env,
    });
  }

  if (!server.url) throw new Error(`MCP server ${server.name} requires url`);

  if (server.transport === "sse") {
    const { SSEClientTransport } = await import(
      "@modelcontextprotocol/sdk/client/sse.js"
    );
    return new SSEClientTransport(new URL(server.url), {
      requestInit: { headers: server.headers },
    } as any);
  }

  const { StreamableHTTPClientTransport } = await import(
    "@modelcontextprotocol/sdk/client/streamableHttp.js"
  );
  return new StreamableHTTPClientTransport(new URL(server.url), {
    requestInit: { headers: server.headers },
  } as any);
}

export async function registerMCP(
  pi: ExtensionAPI,
  options: MCPOptions = {},
): Promise<void> {
  const configPath = options.configPath ?? join(process.cwd(), "mcp.json");
  if (!existsSync(configPath)) return;

  let config: MCPConfig;
  try {
    const raw = JSON.parse(readFileSync(configPath, "utf-8"));
    config = normalizeMCPConfig(parseMCPConfig(raw));
  } catch (error) {
    console.error(`[mcp] invalid config at ${configPath}: ${String(error)}`);
    return;
  }

  for (const server of config.servers) {
    await registerServer(pi, server, options);
  }
}

async function registerServer(
  pi: ExtensionAPI,
  server: MCPServerConfig,
  options: MCPOptions,
): Promise<void> {
  try {
    const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
    const client = new Client({
      name: "pi-generated-agent",
      version: "0.1.0",
    });
    clients.add(client);

    const transport = await createTransport(server);
    await withTimeout(
      client.connect(transport),
      options.connectTimeoutMs ?? 10000,
    );

    const listed = await client.listTools();
    const tools = Array.isArray(listed?.tools) ? listed.tools : [];

    for (const tool of tools as Array<{
      name: string;
      description?: string;
    }>) {
      const registeredName = sanitizeToolName(server.name, tool.name);
      pi.registerTool({
        name: registeredName,
        label: tool.name,
        description:
          tool.description ?? `MCP tool "${tool.name}" from ${server.name}`,
        parameters: Type.Any(),
        async execute(_id, params) {
          try {
            const result = await withTimeout(
              client.callTool({
                name: tool.name,
                arguments: params as Record<string, unknown>,
              }),
              options.callTimeoutMs ?? 60000,
            );
            const text = extractTextContent(result);
            const truncated = truncateText(
              text,
              options.maxOutputBytes ?? 50 * 1024,
            );
            return {
              content: [{ type: "text", text: truncated.text }],
              details: {
                server: server.name,
                tool: tool.name,
                truncated: truncated.truncated,
                isError: Boolean((result as { isError?: boolean }).isError),
              },
            };
          } catch (error) {
            return {
              content: [
                {
                  type: "text",
                  text: `MCP tool "${tool.name}" failed: ${String(error)}`,
                },
              ],
              details: {
                server: server.name,
                tool: tool.name,
                truncated: false,
                isError: true,
              },
              isError: true,
            };
          }
        },
      });
    }
  } catch (error) {
    console.error(
      `[mcp] failed to connect to server ${server.name}: ${String(error)}`,
    );
  }
}
