export type MCPTransport = "stdio" | "http" | "sse";

export interface MCPServerConfig {
  name: string;
  transport: MCPTransport;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
}

export interface MCPConfig {
  servers: MCPServerConfig[];
}

export function expandEnv(
  value: string,
  env: Record<string, string | undefined> = process.env,
): string {
  return value.replace(/\$\{([A-Z0-9_]+)\}/gi, (_match, name: string) => {
    return env[name] ?? "";
  });
}

function expandRecord(
  record: Record<string, string> | undefined,
  env: Record<string, string | undefined>,
): Record<string, string> | undefined {
  if (!record) return undefined;
  const expanded: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    expanded[key] = expandEnv(value, env);
  }
  return expanded;
}

export function parseMCPConfig(raw: unknown): MCPConfig {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("mcp config must be an object");
  }
  const serversRaw = (raw as { servers?: unknown }).servers;
  if (!Array.isArray(serversRaw)) {
    throw new Error("mcp config must contain a servers array");
  }

  const servers: MCPServerConfig[] = [];
  for (const item of serversRaw) {
    if (typeof item !== "object" || item === null) continue;
    const value = item as Record<string, unknown>;
    const name = String(value.name ?? "").trim();
    const transport = String(value.transport ?? "").trim() as MCPTransport;
    if (!name) continue;
    if (transport !== "stdio" && transport !== "http" && transport !== "sse") {
      continue;
    }

    const server: MCPServerConfig = { name, transport };
    if (typeof value.command === "string") server.command = value.command;
    if (Array.isArray(value.args)) {
      server.args = value.args.map((arg) => String(arg));
    }
    if (value.env && typeof value.env === "object") {
      server.env = Object.fromEntries(
        Object.entries(value.env as Record<string, unknown>).map(
          ([key, val]) => [key, String(val)],
        ),
      );
    }
    if (typeof value.url === "string") server.url = value.url;
    if (value.headers && typeof value.headers === "object") {
      server.headers = Object.fromEntries(
        Object.entries(value.headers as Record<string, unknown>).map(
          ([key, val]) => [key, String(val)],
        ),
      );
    }
    servers.push(server);
  }

  return { servers };
}

export function normalizeMCPConfig(
  config: MCPConfig,
  env: Record<string, string | undefined> = process.env,
): MCPConfig {
  return {
    servers: config.servers.map((server) => ({
      ...server,
      env: expandRecord(server.env, env),
      headers: expandRecord(server.headers, env),
      url: server.url ? expandEnv(server.url, env) : undefined,
    })),
  };
}

export function sanitizeToolName(serverName: string, toolName: string): string {
  return `${serverName}_${toolName}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export function extractTextContent(result: unknown): string {
  if (typeof result !== "object" || result === null) return "";
  const content = (result as { content?: unknown }).content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part !== "object" || part === null) return "";
      const value = part as { type?: string; text?: unknown };
      return value.type === "text" ? String(value.text ?? "") : "";
    })
    .filter(Boolean)
    .join("\n");
}

export function truncateText(
  text: string,
  maxBytes: number,
): { text: string; truncated: boolean } {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return { text, truncated: false };
  let sliced = Buffer.from(text, "utf-8")
    .subarray(0, maxBytes)
    .toString("utf-8");
  while (Buffer.byteLength(sliced, "utf-8") > maxBytes) {
    sliced = sliced.slice(0, -1);
  }
  return {
    text: `${sliced}\n\n[Output truncated at ${maxBytes} bytes]`,
    truncated: true,
  };
}
