import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildAgentProject, type Capability } from "./lib/build-agent-project.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUTS = join(ROOT, "benchmark", "outputs");
const echoCase = {
  tool: "echo",
  input: { message: "hello" },
  expected: "hello",
};

const projects: Array<{
  name: string;
  description: string;
  capabilities: Capability[];
}> = [
  {
    name: "mcp-agent",
    description: "Agent with MCP-lite support.",
    capabilities: ["mcp"],
  },
  {
    name: "skill-agent",
    description: "Agent with native Pi skills.",
    capabilities: ["skills"],
  },
  {
    name: "subagent-agent",
    description: "Agent with single-task subagent support.",
    capabilities: ["subagent"],
  },
  {
    name: "plan-mode-agent",
    description: "Agent with lite plan mode.",
    capabilities: ["plan-mode"],
  },
  {
    name: "combo-agent",
    description: "Agent with MCP, skills, subagent and plan mode.",
    capabilities: ["mcp", "skills", "subagent", "plan-mode"],
  },
];

for (const project of projects) {
  buildAgentProject({
    outputDir: join(OUTPUTS, project.name),
    name: project.name,
    description: project.description,
    capabilities: project.capabilities,
    evalCases: [echoCase],
  });
  console.log(`Generated ${project.name}`);
}
