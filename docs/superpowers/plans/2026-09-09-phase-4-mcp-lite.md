# Phase 4 — MCP-lite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 生成物自带 MCP client：读取项目根目录 `mcp.json`，连接本地 stdio 与远程 HTTP/SSE MCP server，发现工具、注册为 Pi tools、调用并返回文本结果。

**Architecture:** `mcp-core.ts` 负责配置解析、环境变量展开、工具名规范化和结果提取，纯逻辑可单测；`mcp.ts` 负责 Pi 适配与 `@modelcontextprotocol/sdk` client 生命周期；MCP server 配置外置在项目根目录，支持 `${ENV_VAR}`。

**Tech Stack:** TypeScript、`typebox`、`@modelcontextprotocol/sdk`、Pi `ExtensionAPI`、`node:test`、`tsx`、DeepSeek `deepseek-v4-flash`。

---

### Task 1: 安装并固定 MCP SDK

**Files:**
- Modify: `package.json`
- Create: `templates/generated/mcp/package.fragment.json`

- [ ] **Step 1: 查询当前稳定版本**

Run:

```bash
npm view @modelcontextprotocol/sdk version
```

Expected: 输出一个具体版本号，例如 `1.x.y`。把该版本记录下来，记为 `<SDK_VERSION>`。

- [ ] **Step 2: 安装到根 devDependencies**

Run:

```bash
npm install --save-dev @modelcontextprotocol/sdk@<SDK_VERSION> --cache /tmp/npm-cache
```

Expected: `package.json` 出现精确版本，`package-lock.json` 更新。

- [ ] **Step 3: 验证 SDK 关键导出**

Run:

```bash
node -e "import('@modelcontextprotocol/sdk/client/index.js').then(m=>console.log('client',Object.keys(m)))"
node -e "import('@modelcontextprotocol/sdk/client/stdio.js').then(m=>console.log('stdio',Object.keys(m)))"
node -e "import('@modelcontextprotocol/sdk/client/streamableHttp.js').then(m=>console.log('http',Object.keys(m)))"
node -e "import('@modelcontextprotocol/sdk/client/sse.js').then(m=>console.log('sse',Object.keys(m)))"
```

Expected: 分别看到 `Client`、`StdioClientTransport`、`StreamableHTTPClientTransport`、`SSEClientTransport`。
如果某个路径或导出名不同，以本步骤实际输出为准，更新 Task 3 代码中的 import。

- [ ] **Step 4: 创建 `package.fragment.json`**

完整内容：

```json
{
  "dependencies": {
    "@modelcontextprotocol/sdk": "<SDK_VERSION>"
  }
}
```

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json templates/generated/mcp/package.fragment.json
git commit -m "chore(mcp): pin model context protocol sdk"
```

---

### Task 2: 实现 mcp-core 纯逻辑与单元测试

**Files:**
- Create: `templates/generated/mcp/extensions/mcp-core.ts`
- Create: `templates/generated/mcp/mcp-core.test.ts`

- [ ] **Step 1: 创建 `mcp-core.ts`**

完整内容：

```ts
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
  const sliced = text.slice(0, maxBytes);
  return {
    text: `${sliced}\n\n[Output truncated at ${maxBytes} bytes]`,
    truncated: true,
  };
}
```

- [ ] **Step 2: 创建 `mcp-core.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  expandEnv,
  extractTextContent,
  normalizeMCPConfig,
  parseMCPConfig,
  sanitizeToolName,
  truncateText,
} from "./extensions/mcp-core.js";

test("expandEnv replaces ${VAR}", () => {
  assert.equal(expandEnv("Bearer ${TOKEN}", { TOKEN: "abc" }), "Bearer abc");
});

test("parseMCPConfig validates server entries", () => {
  const config = parseMCPConfig({
    servers: [
      { name: "fs", transport: "stdio", command: "npx", args: ["-y", "pkg"] },
      { name: "bad", transport: "unknown" },
      { transport: "http", url: "https://example.com" },
    ],
  });
  assert.equal(config.servers.length, 1);
  assert.equal(config.servers[0].name, "fs");
});

test("normalizeMCPConfig expands env and headers", () => {
  const config = normalizeMCPConfig(
    {
      servers: [
        {
          name: "remote",
          transport: "http",
          url: "https://${HOST}/mcp",
          headers: { Authorization: "Bearer ${TOKEN}" },
        },
      ],
    },
    { HOST: "example.com", TOKEN: "secret" },
  );
  assert.equal(config.servers[0].url, "https://example.com/mcp");
  assert.equal(config.servers[0].headers?.Authorization, "Bearer secret");
});

test("sanitizeToolName prefixes and sanitizes", () => {
  assert.equal(sanitizeToolName("my server", "read file"), "my_server_read_file");
});

test("extractTextContent joins text parts", () => {
  assert.equal(
    extractTextContent({ content: [{ type: "text", text: "a" }, { type: "image" }] }),
    "a",
  );
});

test("truncateText marks truncation", () => {
  const result = truncateText("x".repeat(100), 10);
  assert.equal(result.truncated, true);
  assert.ok(result.text.includes("[Output truncated"));
});
```

- [ ] **Step 3: 运行单元测试**

Run:

```bash
npx tsx --test templates/generated/mcp/mcp-core.test.ts
```

Expected: `pass 6`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add templates/generated/mcp
git commit -m "feat(templates): add mcp core helpers"
```

---

### Task 3: 实现 MCP Pi 适配层

**Files:**
- Create: `templates/generated/mcp/extensions/mcp.ts`
- Create: `templates/generated/mcp/mcp.test.ts`

- [ ] **Step 1: 创建 `mcp.ts`**

完整内容：

```ts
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
              details: { server: server.name, tool: tool.name },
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
```

- [ ] **Step 2: 创建 `mcp.test.ts`（fake MCP client 不依赖真实 server）**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerMCP } from "./extensions/mcp.js";

function fakePi() {
  const tools: Array<Record<string, unknown>> = [];
  return {
    tools,
    registerTool(tool: Record<string, unknown>) {
      tools.push(tool);
    },
  } as any;
}

test("registerMCP skips missing config", async () => {
  const pi = fakePi();
  const dir = mkdtempSync(join(tmpdir(), "pi-mcp-missing-"));
  try {
    await registerMCP(pi, { configPath: join(dir, "mcp.json") });
    assert.equal(pi.tools.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("registerMCP ignores invalid config without crashing", async () => {
  const pi = fakePi();
  const dir = mkdtempSync(join(tmpdir(), "pi-mcp-invalid-"));
  try {
    const configPath = join(dir, "mcp.json");
    writeFileSync(configPath, "not json", "utf-8");
    await registerMCP(pi, { configPath });
    assert.equal(pi.tools.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
```

- [ ] **Step 3: 运行 adapter 测试**

Run:

```bash
npx tsx --test templates/generated/mcp/mcp.test.ts
```

Expected: `pass 2`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add templates/generated/mcp
git commit -m "feat(templates): add mcp pi adapter"
```

---

### Task 4: 创建 mcp 配置示例与文档

**Files:**
- Create: `templates/generated/mcp/mcp.example.json`
- Create: `templates/generated/mcp/README.md`

- [ ] **Step 1: 创建 `mcp.example.json`**

完整内容：

```json
{
  "servers": [
    {
      "name": "filesystem",
      "transport": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"],
      "env": {
        "LOG_LEVEL": "error"
      }
    },
    {
      "name": "remote-tools",
      "transport": "http",
      "url": "https://example.com/mcp",
      "headers": {
        "Authorization": "Bearer ${MY_MCP_TOKEN}"
      }
    }
  ]
}
```

- [ ] **Step 2: 创建 `README.md`**

完整内容：

```markdown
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
```

- [ ] **Step 3: 验证 JSON**

Run:

```bash
node -e "JSON.parse(require('fs').readFileSync('templates/generated/mcp/mcp.example.json','utf8')); console.log('ok')"
```

Expected: `ok`

- [ ] **Step 4: Commit**

```bash
git add templates/generated/mcp
git commit -m "docs(templates): add mcp example and guide"
```

---

### Task 5: 本地 stdio 真实 MCP E2E

**Files:**
- Create: `benchmark/e2e/mcp-stdio.test.ts`
- Modify: `package.json`

- [ ] **Step 1: 创建 `benchmark/e2e/mcp-stdio.test.ts`**

完整内容：

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerMCP } from "../../templates/generated/mcp/extensions/mcp.js";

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
              command: "npx",
              args: [
                "-y",
                "@modelcontextprotocol/server-filesystem",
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
      rmSync(base, { recursive: true, force: true });
    }
  },
);
```

- [ ] **Step 2: 增加测试脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"test:e2e:mcp-stdio": "tsx --test benchmark/e2e/mcp-stdio.test.ts"
```

- [ ] **Step 3: 运行 E2E**

Run:

```bash
npm run test:e2e:mcp-stdio
```

Expected: `pass 1`、`fail 0`。

- [ ] **Step 4: Commit**

```bash
git add benchmark/e2e/mcp-stdio.test.ts package.json
git commit -m "test(e2e): verify mcp stdio server"
```

---

### Task 6: 远程 HTTP MCP E2E

**Files:**
- Create: `benchmark/e2e/helpers/mcp-http-server.ts`
- Create: `benchmark/e2e/mcp-http.test.ts`

- [ ] **Step 1: 侦察 SDK server API**

Run:

```bash
node -e "import('@modelcontextprotocol/sdk/server/index.js').then(m=>console.log('server',Object.keys(m)))"
node -e "import('@modelcontextprotocol/sdk/server/streamableHttp.js').then(m=>console.log('http-server',Object.keys(m)))"
```

Expected: 能看到 `Server`、`StreamableHTTPServerTransport` 等导出。以实际输出为准。

- [ ] **Step 2: 创建本地 HTTP MCP server helper**

按上一步实际 API 编写 `benchmark/e2e/helpers/mcp-http-server.ts`，最小要求：

- 启动一个 `node:http` server；
- 使用 SDK `Server` 注册一个工具 `echo`；
- 使用 `StreamableHTTPServerTransport` 处理请求；
- 返回监听端口和关闭函数。

如果 SDK API 与预期不同，允许使用最小手写 JSON-RPC HTTP server 替代，但必须支持：

- `initialize`
- `tools/list`
- `tools/call`

- [ ] **Step 3: 创建 `mcp-http.test.ts`**

测试流程：

1. 启动 helper；
2. 写一个临时 `mcp.json`：

```json
{
  "servers": [
    {
      "name": "remote",
      "transport": "http",
      "url": "http://127.0.0.1:<PORT>/mcp",
      "headers": {}
    }
  ]
}
```

3. `await registerMCP(fakePi, { configPath })`；
4. 找到 `remote_echo`；
5. 调用并断言返回 `mcp-http-ok`。

- [ ] **Step 4: 增加测试脚本**

在根 `package.json` 的 `scripts` 中加入：

```json
"test:e2e:mcp-http": "tsx --test benchmark/e2e/mcp-http.test.ts"
```

- [ ] **Step 5: 运行 E2E**

Run:

```bash
npm run test:e2e:mcp-http
```

Expected: `pass 1`、`fail 0`。

- [ ] **Step 6: Commit**

```bash
git add benchmark/e2e package.json
git commit -m "test(e2e): verify mcp http transport"
```

---

### Task 7: Phase 4 完成验证

- [ ] **Step 1: 全量验证**

Run:

```bash
npm run check
npx tsx --test templates/generated/mcp/mcp-core.test.ts templates/generated/mcp/mcp.test.ts
npm run test:e2e:mcp-stdio
npm run test:e2e:mcp-http
```

Expected: 全部通过。

- [ ] **Step 2: 确认没有生产级 MCP 能力混入**

Run:

```bash
grep -rn "resources\|prompts\|OAuth\|reconnect" templates/generated/mcp/extensions || true
```

Expected: 无输出。

- [ ] **Step 3: Commit 修复项（如有）**

```bash
git add -A
git commit -m "chore: phase 4 verification fixes"
```

---

## Phase 4 完成标准

- [ ] MCP SDK 精确锁版本
- [ ] `mcp-core.ts` 纯逻辑单测通过
- [ ] `mcp.ts` 能读取 `mcp.json` 并动态注册工具
- [ ] 本地 stdio MCP E2E 通过
- [ ] 远程 HTTP MCP E2E 通过
- [ ] 缺失/非法 `mcp.json` 不导致崩溃
- [ ] 输出截断生效
- [ ] 无 OAuth / resources / prompts / 自动重连代码
