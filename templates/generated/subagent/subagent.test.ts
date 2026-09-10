import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerSubAgent } from "./extensions/subagent.js";

function fakePi() {
  const tools: Array<Record<string, unknown>> = [];
  return {
    tools,
    registerTool(tool: Record<string, unknown>) {
      tools.push(tool);
    },
  } as any;
}

test("registerSubAgent registers run_subagent", () => {
  const pi = fakePi();
  const dir = mkdtempSync(join(tmpdir(), "pi-subagent-register-"));
  try {
    mkdirSync(dir, { recursive: true });
    registerSubAgent(pi, { agentsDir: dir });
    assert.ok(pi.tools.some((tool: any) => tool.name === "run_subagent"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("run_subagent reports unknown agent without spawning", async () => {
  const pi = fakePi();
  const dir = mkdtempSync(join(tmpdir(), "pi-subagent-unknown-"));
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "worker.md"),
      "---\nname: worker\ndescription: test\n---\n\nBody",
      "utf-8",
    );
    registerSubAgent(pi, { agentsDir: dir });
    const tool = pi.tools.find((item: any) => item.name === "run_subagent") as any;
    const result = await tool.execute(
      "id",
      { agent: "missing", task: "hello" },
      undefined,
      undefined,
      { cwd: dir },
    );
    assert.equal(result.isError, true);
    assert.ok(result.content[0].text.includes("Unknown agent"));
    assert.ok(result.content[0].text.includes("worker"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
