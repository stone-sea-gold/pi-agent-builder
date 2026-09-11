import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerSubAgent } from "../../templates/generated/subagent/extensions/subagent.js";

function fakePi() {
  const tools: Array<Record<string, unknown>> = [];
  return {
    tools,
    registerTool(tool: Record<string, unknown>) {
      tools.push(tool);
    },
  } as any;
}

const skipModel =
  process.env.E2E_SKIP_MODEL === "1"
    ? "E2E_SKIP_MODEL=1"
    : false;

test(
  "run_subagent completes a real DeepSeek task",
  { timeout: 180000, skip: skipModel },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), "pi-subagent-e2e-"));
    try {
      mkdirSync(join(dir, "agents"), { recursive: true });
      writeFileSync(
        join(dir, "agents", "worker.md"),
        [
          "---",
          "name: worker",
          "description: E2E worker",
          "provider: deepseek",
          "model: deepseek-v4-flash",
          "---",
          "",
          "You are a worker agent.",
          "Complete the task exactly.",
          "If asked to reply with a token, output only that token.",
          "",
        ].join("\n"),
        "utf-8",
      );

      const pi = fakePi();
      registerSubAgent(pi, {
        agentsDir: join(dir, "agents"),
        command: "pi",
        timeoutMs: 120000,
        maxOutputBytes: 50 * 1024,
      });

      const tool = pi.tools.find((item: any) => item.name === "run_subagent") as any;
      const result = await tool.execute(
        "id",
        { agent: "worker", task: "Reply with exactly SUBAGENT_OK" },
        undefined,
        undefined,
        { cwd: dir },
      );

      assert.equal(result.isError ?? false, false, JSON.stringify(result));
      assert.ok(
        String(result.content?.[0]?.text ?? "").includes("SUBAGENT_OK"),
        JSON.stringify(result),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
