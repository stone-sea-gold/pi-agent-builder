import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf-8");
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

export async function startMcpHttpServer(): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== "POST" && req.method !== "GET") {
      res.writeHead(405).end();
      return;
    }
    try {
      const body = req.method === "POST" ? await readBody(req) : {};
      const mcpServer = new McpServer({
        name: "local-http-mcp",
        version: "1.0.0",
      });
      mcpServer.registerTool(
        "echo",
        {
          description: "Echo a message",
          inputSchema: {
            message: z.string(),
          },
        },
        async ({ message }: { message: string }) => ({
          content: [{ type: "text", text: `mcp-http-ok:${message}` }],
        }),
      );
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, body);
      res.on("close", () => {
        void transport.close();
        void mcpServer.close();
      });
    } catch (error) {
      if (!res.headersSent) {
        res.writeHead(500).end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: String(error) }, id: null }));
      }
    }
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Failed to start HTTP server");
  }
  return {
    url: `http://127.0.0.1:${address.port}/mcp`,
    close: () =>
      new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
