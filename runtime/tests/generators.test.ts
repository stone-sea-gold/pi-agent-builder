import { test } from "node:test";
import assert from "node:assert/strict";
import { subagentGenerator } from "../src/generators/subagent.js";
import { mcpGenerator } from "../src/generators/mcp.js";
import { skillsGenerator } from "../src/generators/skills.js";
import { planModeGenerator } from "../src/generators/plan-mode.js";
import type { GenerateContext } from "../src/generator/types.js";

const ctx = {} as GenerateContext;

const allGenerators = [
  subagentGenerator,
  mcpGenerator,
  skillsGenerator,
  planModeGenerator,
];

test("all generators return files without runtime imports", async () => {
  for (const gen of allGenerators) {
    const files = await gen.generate(ctx, { testMode: true });
    assert.ok(files.length > 0, `${gen.id} should produce files`);
    for (const file of files) {
      assert.ok(
        !file.content.includes('from "@pi-agent-builder/runtime"'),
        `${gen.id} output must not import runtime`,
      );
      assert.ok(
        !file.content.includes('require("@pi-agent-builder/runtime")'),
        `${gen.id} output must not require runtime`,
      );
    }
  }
});

test("subagent generator emits run_subagent", async () => {
  const files = await subagentGenerator.generate(ctx, { testMode: true });
  const content = files.map((file) => file.content).join("\n");
  assert.ok(content.includes("run_subagent"));
});

test("mcp generator emits mcp adapter and example", async () => {
  const files = await mcpGenerator.generate(ctx, { testMode: true });
  assert.ok(files.some((file) => file.path === "extensions/mcp.ts"));
  assert.ok(files.some((file) => file.path === "mcp.example.json"));
});

test("skills generator emits native skill template", async () => {
  const files = await skillsGenerator.generate(ctx, {});
  assert.ok(files.some((file) => file.path === "skills/README.md"));
  assert.ok(files.some((file) => file.path === "skills/_example/SKILL.md"));
});

test("plan-mode generator emits /plan and /todos", async () => {
  const files = await planModeGenerator.generate(ctx, {});
  const content = files.map((file) => file.content).join("\n");
  assert.ok(content.includes("registerCommand"));
  assert.ok(content.includes("todos"));
});
