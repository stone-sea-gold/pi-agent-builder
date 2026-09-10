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
