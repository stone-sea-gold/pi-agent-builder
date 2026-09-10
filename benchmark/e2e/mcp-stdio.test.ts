import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeMCPClients, registerMCP } from "../../templates/generated/mcp/extensions/mcp.js";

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
  "registerMCP connects to a real filesystem stdio server",
  { timeout: 180000 },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "pi-mcp-stdio-"));
    const workspace = join(base, "workspace");
    mkdirSync(workspace, { recursive: true });
    writeFileSync(join(workspace, "hello.txt"), "MCP_STDIO_OK", "utf-8");

    const configPath = join(base, "mcp.json");
    writeFileSync(
      configPath,
      JSON.stringify(
        {
          servers: [
            {
              name: "fs",
              transport: "stdio",
              command: process.execPath,
              args: [
                join(
                  process.cwd(),
                  "node_modules",
                  "@modelcontextprotocol",
                  "server-filesystem",
                  "dist",
                  "index.js",
                ),
                workspace,
              ],
            },
          ],
        },
        null,
        2,
      ),
      "utf-8",
    );

    const pi = fakePi();
    try {
      await registerMCP(pi, {
        configPath,
        connectTimeoutMs: 60000,
        callTimeoutMs: 30000,
      });
      const readTool = pi.tools.find((tool: any) =>
        /read.*file/.test(tool.name),
      ) as any;
      assert.ok(readTool, `tools: ${JSON.stringify(pi.tools.map((t: any) => t.name))}`);
      const result = await readTool.execute(
        "id",
        { path: join(workspace, "hello.txt") },
        undefined,
        undefined,
        undefined,
      );
      assert.ok(String(result.content[0].text).includes("MCP_STDIO_OK"));
    } finally {
      await closeMCPClients();
      rmSync(base, { recursive: true, force: true });
    }
  },
);
