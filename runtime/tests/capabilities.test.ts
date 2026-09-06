import { test } from "node:test";
import assert from "node:assert/strict";
import { createMCPCapability } from "../src/capabilities/mcp.js";
import { createSubAgentCapability } from "../src/capabilities/subagent.js";

function fakePi() {
  const tools: any[] = [];
  return {
    tools,
    registerTool(tool: any) {
      tools.push(tool);
    },
  };
}

test("MCP capability registers mcp_echo tool in test mode", async () => {
  const pi = fakePi() as any;
  const plugin = createMCPCapability({ testMode: true, servers: [] });
  await plugin.activate({ pi, config: {} });
  assert.equal(pi.tools.some((t: any) => t.name === "mcp_echo"), true);
});

test("Sub-agent capability registers run_subagent tool", async () => {
  const pi = fakePi() as any;
  const plugin = createSubAgentCapability({ testMode: true });
  await plugin.activate({ pi, config: {} });
  assert.equal(pi.tools.some((t: any) => t.name === "run_subagent"), true);
});
