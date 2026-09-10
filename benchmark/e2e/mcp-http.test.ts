import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeMCPClients, registerMCP } from "../../templates/generated/mcp/extensions/mcp.js";
import { startMcpHttpServer } from "./helpers/mcp-http-server.js";

function fakePi() {
  const tools: Array<Record<string, unknown>> = [];
  return {
    tools,
    registerTool(tool: Record<string, unknown>) {
      tools.push(tool);
    },
  } as any;
}

test(
  "registerMCP connects to a local HTTP MCP server",
  { timeout: 60000 },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "pi-mcp-http-"));
    const http = await startMcpHttpServer();
    try {
      const configPath = join(base, "mcp.json");
      writeFileSync(
        configPath,
        JSON.stringify(
          {
            servers: [
              {
                name: "remote",
                transport: "http",
                url: http.url,
                headers: {},
              },
            ],
          },
          null,
          2,
        ),
        "utf-8",
      );

      const pi = fakePi();
      await registerMCP(pi, {
        configPath,
        connectTimeoutMs: 30000,
        callTimeoutMs: 15000,
      });
      const echoTool = pi.tools.find((tool: any) => tool.name === "remote_echo") as any;
      assert.ok(echoTool, `tools: ${JSON.stringify(pi.tools.map((t: any) => t.name))}`);
      const result = await echoTool.execute(
        "id",
        { message: "hello" },
        undefined,
        undefined,
        undefined,
      );
      assert.ok(String(result.content[0].text).includes("mcp-http-ok:hello"));
    } finally {
      await closeMCPClients();
      await http.close();
      rmSync(base, { recursive: true, force: true });
    }
  },
);
