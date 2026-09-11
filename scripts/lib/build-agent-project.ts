import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type Capability = "mcp" | "skills" | "subagent" | "plan-mode";

export interface BuildProjectOptions {
  outputDir: string;
  name: string;
  description: string;
  capabilities: Capability[];
  evalCases: Array<Record<string, unknown>>;
}

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CAPABILITY_FILES: Record<Capability, string[]> = {
  mcp: ["extensions/mcp.ts", "extensions/mcp-core.ts", "mcp.example.json"],
  skills: ["skills/README.md", "skills/_example/SKILL.md"],
  subagent: [
    "extensions/subagent.ts",
    "extensions/subagent-core.ts",
    "agents/README.md",
    "agents/_example.md",
  ],
  "plan-mode": ["extensions/plan-mode.ts", "extensions/plan-mode-core.ts"],
};

function copyBase(outputDir: string): void {
  const base = join(REPO_ROOT, "templates", "project");
  cpSync(base, outputDir, { recursive: true });
}

function copyCapability(outputDir: string, capability: Capability): void {
  const sourceRoot = join(REPO_ROOT, "templates", "generated", capability);
  if (!existsSync(sourceRoot)) {
    throw new Error(`Missing generated template: ${sourceRoot}`);
  }
  for (const relativePath of CAPABILITY_FILES[capability]) {
    const source = join(sourceRoot, relativePath);
    const target = join(outputDir, relativePath);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
}

function mergePackageJson(outputDir: string, options: BuildProjectOptions): void {
  const packagePath = join(outputDir, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf-8"));

  pkg.name = options.name;
  pkg.description = options.description;
  pkg.pi = { extensions: ["./extensions/agent.ts"] };

  if (options.capabilities.includes("skills")) {
    pkg.pi.skills = ["./skills"];
  }

  if (options.capabilities.includes("mcp")) {
    const fragmentPath = join(
      REPO_ROOT,
      "templates",
      "generated",
      "mcp",
      "package.fragment.json",
    );
    const fragment = JSON.parse(readFileSync(fragmentPath, "utf-8"));
    pkg.dependencies = {
      ...(pkg.dependencies ?? {}),
      ...(fragment.dependencies ?? {}),
    };
  }

  pkg.peerDependencies = {
    "@earendil-works/pi-coding-agent": "*",
    typebox: "*",
    ...(pkg.peerDependencies ?? {}),
  };

  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`, "utf-8");
}

function buildAgentTs(outputDir: string, options: BuildProjectOptions): void {
  const lines: string[] = [
    'import { Type } from "typebox";',
    'import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";',
    'import { tools } from "./tools";',
  ];

  if (options.capabilities.includes("mcp")) {
    lines.push('import { registerMCP } from "./mcp";');
  }
  if (options.capabilities.includes("subagent")) {
    lines.push('import { registerSubAgent } from "./subagent";');
  }
  if (options.capabilities.includes("plan-mode")) {
    lines.push('import { registerPlanMode } from "./plan-mode";');
  }

  lines.push("", "export default async function (pi: ExtensionAPI) {");
  lines.push("  pi.registerTool({");
  lines.push('    name: "echo",');
  lines.push('    label: "Echo",');
  lines.push('    description: "Echo a message.",');
  lines.push("    parameters: Type.Object({ message: Type.String() }),");
  lines.push("    async execute(_id, params) {");
  lines.push(
    '      return { content: [{ type: "text", text: String(tools.echo(params)) }], details: undefined };',
  );
  lines.push("    },");
  lines.push("  });");
  lines.push("");
  lines.push('  pi.registerCommand("help", {');
  lines.push('    description: "Show help",');
  lines.push("    handler: async (_args, ctx) => {");
  lines.push(
    '      if (ctx.hasUI) ctx.ui.notify("Please read USER_MANUAL.md", "info");',
  );
  lines.push("    },");
  lines.push("  });");

  if (options.capabilities.includes("mcp")) lines.push("", "  await registerMCP(pi);");
  if (options.capabilities.includes("subagent")) lines.push("", "  registerSubAgent(pi);");
  if (options.capabilities.includes("plan-mode")) lines.push("", "  registerPlanMode(pi);");

  lines.push("}", "");
  writeFileSync(join(outputDir, "extensions", "agent.ts"), lines.join("\n"), "utf-8");
}

function writeEval(outputDir: string, options: BuildProjectOptions): void {
  writeFileSync(
    join(outputDir, "eval", "cases.json"),
    `${JSON.stringify(options.evalCases, null, 2)}\n`,
    "utf-8",
  );
}

function writeManual(outputDir: string, options: BuildProjectOptions): void {
  const capabilities = options.capabilities.length
    ? options.capabilities.map((capability) => `- ${capability}`).join("\n")
    : "- (none)";
  const lines = [
    `# ${options.name} 使用手册`,
    "",
    options.description,
    "",
    "## 工具",
    "",
    "- `echo`",
    ...(options.capabilities.includes("mcp")
      ? ["- MCP 工具（由 `mcp.json` 动态注册）"]
      : []),
    ...(options.capabilities.includes("subagent") ? ["- `run_subagent`"] : []),
    "",
    "## 命令",
    "",
    "- `/help`",
    ...(options.capabilities.includes("plan-mode")
      ? ["- `/plan`", "- `/todos`"]
      : []),
    ...(options.capabilities.includes("skills")
      ? ["- `/skill:<name>`（Pi 原生 skill 命令）"]
      : []),
    "",
    "## 能力",
    "",
    capabilities,
    "",
  ];
  writeFileSync(join(outputDir, "USER_MANUAL.md"), lines.join("\n"), "utf-8");
}

export function buildAgentProject(options: BuildProjectOptions): void {
  rmSync(options.outputDir, { recursive: true, force: true });
  mkdirSync(options.outputDir, { recursive: true });
  copyBase(options.outputDir);

  for (const capability of options.capabilities) {
    copyCapability(options.outputDir, capability);
  }

  mergePackageJson(options.outputDir, options);
  buildAgentTs(options.outputDir, options);
  writeEval(options.outputDir, options);
  writeManual(options.outputDir, options);
}
