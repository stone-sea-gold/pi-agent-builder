// Example: use the host-side generator library to emit self-contained L5
// capability files into a target directory.
//
// Run: npx tsx runtime/examples/generate-self-contained-agent.ts --out /tmp/demo-agent

import { parseArgs } from "node:util";
import { GeneratorRegistry, writeGeneratedFiles, subagentGenerator, mcpGenerator, skillsGenerator, planModeGenerator, sandboxGenerator } from "../src/index.js";

const { values } = parseArgs({
  options: { out: { type: "string", default: "/tmp/demo-agent" } },
});

const registry = new GeneratorRegistry();
registry.register(subagentGenerator);
registry.register(mcpGenerator);
registry.register(skillsGenerator);
registry.register(planModeGenerator);
registry.register(sandboxGenerator);

const ctx = { agentName: "demo-agent", outputDir: values.out };

const outputs = [
  await registry.generate("capability.subagent", ctx, { testMode: true }),
  await registry.generate("capability.mcp", ctx, { testMode: true }),
  await registry.generate("capability.skills", ctx, {}),
  await registry.generate("capability.plan-mode", ctx, {}),
  await registry.generate("capability.sandbox", ctx, { enabled: false }),
];

const files = outputs.flat();
writeGeneratedFiles(values.out, files);
console.log(`Generated ${files.length} self-contained files into ${values.out}`);
