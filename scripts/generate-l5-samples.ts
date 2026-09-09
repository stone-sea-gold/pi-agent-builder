// Generates complete self-contained L5 sample agents under benchmark/outputs.
// Run: npx tsx scripts/generate-l5-samples.ts

import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  GeneratorRegistry,
  subagentGenerator,
  mcpGenerator,
  skillsGenerator,
  planModeGenerator,
  sandboxGenerator,
} from "../runtime/src/index.js";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_ROOT = join(ROOT, "benchmark", "outputs");

interface SampleSpec {
  id: string;
  description: string;
  files: Array<{ path: string; content: string }>;
  agentImports: string[];
  agentCalls: string[];
}

function writeProject(dir: string, spec: SampleSpec) {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const pkg = {
    name: spec.id,
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: {
      "check:manual": "node scripts/check-manual.mjs",
      check: "tsc --noEmit",
      eval: "tsx eval/run-eval.ts",
    },
    pi: { extensions: ["./extensions/agent.ts"] },
  };

  const tsconfig = {
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "Bundler",
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      allowImportingTsExtensions: true,
      types: ["node"],
    },
    include: ["extensions/**/*.ts", "eval/**/*.ts"],
  };

  const tools = `// Pure tool logic for the sample agent.
export type ToolInput = Record<string, unknown>;
export type ToolOutput = string;

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  echo(input) {
    return String(input.message ?? "");
  },
};
`;

  const imports = spec.agentImports.map((imp) => `import ${imp};`).join("\n");
  const calls = spec.agentCalls.join("\n");
  const agent = `import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";
${imports}

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "echo",
    label: "Echo",
    description: "Echo a message.",
    parameters: Type.Object({ message: Type.String() }),
    async execute(_id, params) {
      const out = await tools.echo(params);
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  pi.registerCommand("help", {
    description: "Show help",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Please read USER_MANUAL.md", "info");
    },
  });

${calls}
}
`;

  const evalCases = [
    { tool: "echo", input: { message: "hello" }, expected: "hello" },
  ];
  const evalRunner = `import { readFileSync } from "node:fs";
import { tools } from "../extensions/tools";
type Case = { tool: string; input: Record<string, unknown>; expected: string };
const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf-8")) as Case[];
let passed = 0;
for (const c of cases) {
  const fn = tools[c.tool];
  if (!fn) { console.log("FAIL missing " + c.tool); continue; }
  const actual = String(await fn(c.input));
  const ok = actual === c.expected;
  if (ok) passed++;
  console.log((ok ? "PASS" : "FAIL") + " " + c.tool);
}
console.log("\\n" + passed + "/" + cases.length + " passed");
process.exit(passed === cases.length ? 0 : 1);
`;

  const manual = `# ${spec.id}

${spec.description}

## Tools
- echo

## Commands
- /help

## Capabilities
${spec.agentCalls.map((c) => `- ${c.trim()}`).join("\n")}
`;

  const files: Record<string, string> = {
    "package.json": JSON.stringify(pkg, null, 2) + "\n",
    "tsconfig.json": JSON.stringify(tsconfig, null, 2) + "\n",
    "extensions/tools.ts": tools,
    "extensions/agent.ts": agent,
    "eval/cases.json": JSON.stringify(evalCases, null, 2) + "\n",
    "eval/run-eval.ts": evalRunner,
    "USER_MANUAL.md": manual,
    "README.md": `# ${spec.id}\n\nSee USER_MANUAL.md\n`,
  };

  for (const f of spec.files) files[f.path] = f.content;
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content, "utf-8");
  }
}

async function main() {
  const registry = new GeneratorRegistry();
  registry.register(subagentGenerator);
  registry.register(mcpGenerator);
  registry.register(skillsGenerator);
  registry.register(planModeGenerator);
  registry.register(sandboxGenerator);

  const ctx = { agentName: "sample", outputDir: OUTPUT_ROOT };
  const specs: SampleSpec[] = [];

  specs.push({
    id: "subagent-agent",
    description: "A sample agent with self-contained sub-agent support.",
    files: await registry.generate("capability.subagent", ctx, { testMode: true }),
    agentImports: ['{ registerSubAgent } from "./subagent"'],
    agentCalls: ['  registerSubAgent(pi, { testMode: true });'],
  });

  specs.push({
    id: "mcp-agent",
    description: "A sample agent with self-contained MCP support.",
    files: await registry.generate("capability.mcp", ctx, { testMode: true, servers: [] }),
    agentImports: ['{ registerMCP } from "./mcp"'],
    agentCalls: ['  registerMCP(pi, { testMode: true, servers: [] });'],
  });

  specs.push({
    id: "skills-agent",
    description: "A sample agent with self-contained skill discovery/create support.",
    files: await registry.generate("capability.skills", ctx, { skillDirs: ["./.pi/skills"] }),
    agentImports: ['{ registerSkills } from "./skills"'],
    agentCalls: ['  registerSkills(pi, { skillDirs: ["./.pi/skills"] });'],
  });

  specs.push({
    id: "plan-mode-agent",
    description: "A sample agent with self-contained plan mode support.",
    files: await registry.generate("capability.plan-mode", ctx, {}),
    agentImports: ['{ registerPlanMode } from "./plan-mode"'],
    agentCalls: ['  registerPlanMode(pi, {});'],
  });

  specs.push({
    id: "sandbox-agent",
    description: "A sample agent with self-contained sandbox config support.",
    files: await registry.generate("capability.sandbox", ctx, { enabled: false }),
    agentImports: ['{ registerSandbox } from "./sandbox"'],
    agentCalls: ['  registerSandbox(pi);'],
  });

  specs.push({
    id: "combo-agent",
    description: "A sample agent combining subagent, mcp, skills, plan mode.",
    files: [
      ...(await registry.generate("capability.subagent", ctx, { testMode: true })),
      ...(await registry.generate("capability.mcp", ctx, { testMode: true, servers: [] })),
      ...(await registry.generate("capability.skills", ctx, { skillDirs: ["./.pi/skills"] })),
      ...(await registry.generate("capability.plan-mode", ctx, {})),
    ],
    agentImports: [
      '{ registerSubAgent } from "./subagent"',
      '{ registerMCP } from "./mcp"',
      '{ registerSkills } from "./skills"',
      '{ registerPlanMode } from "./plan-mode"',
    ],
    agentCalls: [
      '  registerSubAgent(pi, { testMode: true });',
      '  registerMCP(pi, { testMode: true, servers: [] });',
      '  registerSkills(pi, { skillDirs: ["./.pi/skills"] });',
      '  registerPlanMode(pi, {});',
    ],
  });

  for (const spec of specs) {
    const dir = join(OUTPUT_ROOT, spec.id);
    writeProject(dir, spec);
    console.log(`Generated ${spec.id}`);
  }
}

main();
