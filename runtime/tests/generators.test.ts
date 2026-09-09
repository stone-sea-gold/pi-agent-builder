import { test } from "node:test";
import assert from "node:assert/strict";
import { subagentGenerator } from "../src/generators/subagent.js";
import { mcpGenerator } from "../src/generators/mcp.js";
import { skillsGenerator } from "../src/generators/skills.js";
import { sandboxGenerator } from "../src/generators/sandbox.js";
import { planModeGenerator } from "../src/generators/plan-mode.js";
import type { GenerateContext } from "../src/generator/types.js";

const ctx = {} as GenerateContext;

const allGenerators = [
  subagentGenerator,
  mcpGenerator,
  skillsGenerator,
  sandboxGenerator,
  planModeGenerator,
];

test("all generators return files without runtime imports", async () => {
  for (const gen of allGenerators) {
    const files = await gen.generate(ctx, { testMode: true });
    assert.ok(files.length > 0, `${gen.id} should produce files`);
    for (const file of files) {
      assert.ok(!file.content.includes("from \"@pi-agent-builder/runtime\""), `${gen.id} output must not import runtime`);
      assert.ok(!file.content.includes("require(\"@pi-agent-builder/runtime\")"), `${gen.id} output must not require runtime`);
    }
  }
});

test("subagent generator emits run_subagent", async () => {
  const files = await subagentGenerator.generate(ctx, { testMode: true });
  assert.ok(files.some((f) => f.content.includes("run_subagent")));
});

test("mcp generator emits mcp_echo", async () => {
  const files = await mcpGenerator.generate(ctx, { testMode: true });
  assert.ok(files.some((f) => f.content.includes("mcp_echo")));
});

test("skills generator emits skills-core and skills adapter", async () => {
  const files = await skillsGenerator.generate(ctx, {});
  assert.ok(files.some((f) => f.path === "extensions/skills-core.ts"));
  assert.ok(files.some((f) => f.path === "extensions/skills.ts"));
});

test("plan-mode generator emits /plan and /todos", async () => {
  const files = await planModeGenerator.generate(ctx, {});
  const content = files.map((f) => f.content).join("\n");
  assert.ok(content.includes("registerCommand"));
  assert.ok(content.includes("todos"));
});
