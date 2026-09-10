import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mcpGenerator,
  planModeGenerator,
  skillsGenerator,
  subagentGenerator,
} from "../src/generators/index.js";
import { loadTemplateFiles } from "../src/generators/template-loader.js";
import type { CapabilityGenerator } from "../src/generator/types.js";

const cases: Array<{
  capability: string;
  generator: CapabilityGenerator;
  files: string[];
}> = [
  {
    capability: "mcp",
    generator: mcpGenerator,
    files: ["extensions/mcp.ts", "extensions/mcp-core.ts", "mcp.example.json"],
  },
  {
    capability: "skills",
    generator: skillsGenerator,
    files: ["skills/README.md", "skills/_example/SKILL.md"],
  },
  {
    capability: "subagent",
    generator: subagentGenerator,
    files: [
      "extensions/subagent.ts",
      "extensions/subagent-core.ts",
      "agents/README.md",
      "agents/_example.md",
    ],
  },
  {
    capability: "plan-mode",
    generator: planModeGenerator,
    files: ["extensions/plan-mode.ts", "extensions/plan-mode-core.ts"],
  },
];

test("generator outputs match templates/generated", async () => {
  for (const item of cases) {
    const actual = await item.generator.generate({} as any, {});
    const expected = loadTemplateFiles(item.capability, item.files);
    assert.deepEqual(actual, expected, item.capability);
  }
});
