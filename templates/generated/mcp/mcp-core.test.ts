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
