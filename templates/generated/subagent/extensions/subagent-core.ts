import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export interface AgentConfig {
  name: string;
  description: string;
  tools?: string[];
  model?: string;
  provider?: string;
  systemPrompt: string;
  filePath: string;
}

export interface ParsedFrontmatter {
  data: Record<string, string>;
  body: string;
}

export interface JsonEvent {
  type?: string;
  message?: {
    role?: string;
    content?: string | Array<{ type?: string; text?: string }>;
    errorMessage?: string;
    stopReason?: string;
  };
  [key: string]: unknown;
}

export function parseFrontmatter(content: string): ParsedFrontmatter {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(content);
  if (!match) return { data: {}, body: content.trim() };

  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const index = line.indexOf(":");
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (key) data[key] = value;
  }
  return { data, body: match[2].trim() };
}

export function discoverAgents(agentsDir: string): AgentConfig[] {
  if (!existsSync(agentsDir)) return [];

  const agents: AgentConfig[] = [];
  for (const entry of readdirSync(agentsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;

    const filePath = join(agentsDir, entry.name);
    const { data, body } = parseFrontmatter(readFileSync(filePath, "utf-8"));
    if (!data.name || !data.description) continue;

    const tools = data.tools
      ?.split(",")
      .map((tool) => tool.trim())
      .filter(Boolean);

    agents.push({
      name: data.name,
      description: data.description,
      tools: tools && tools.length > 0 ? tools : undefined,
      model: data.model,
      provider: data.provider || undefined,
      systemPrompt: body,
      filePath,
    });
  }

  return agents.sort((a, b) => a.name.localeCompare(b.name));
}

export function findAgent(agentsDir: string, name: string): AgentConfig | undefined {
  return discoverAgents(agentsDir).find((agent) => agent.name === name);
}

export function parseJsonLine(line: string): JsonEvent | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed) as JsonEvent;
  } catch {
    return undefined;
  }
}

export function extractFinalAssistantText(events: JsonEvent[]): string {
  for (let i = events.length - 1; i >= 0; i--) {
    const message = events[i].message;
    if (message?.role !== "assistant") continue;
    const content = message.content;
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
      const texts = content
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text as string);
      if (texts.length > 0) return texts.join("\n");
    }
  }
  return "";
}

export function truncateText(
  text: string,
  maxBytes: number,
): { text: string; truncated: boolean } {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return { text, truncated: false };
  let sliced = Buffer.from(text, "utf-8")
    .subarray(0, maxBytes)
    .toString("utf-8");
  while (Buffer.byteLength(sliced, "utf-8") > maxBytes) {
    sliced = sliced.slice(0, -1);
  }
  return {
    text: `${sliced}\n\n[Output truncated at ${maxBytes} bytes]`,
    truncated: true,
  };
}

export function buildSubagentArgs(
  agent: AgentConfig,
  task: string,
  promptPath?: string,
): string[] {
  const args = ["--mode", "json", "-p", "--no-session"];
  if (agent.provider) args.push("--provider", agent.provider);
  if (agent.model) args.push("--model", agent.model);
  if (agent.tools && agent.tools.length > 0) {
    args.push("--tools", agent.tools.join(","));
  }
  if (promptPath) args.push("--append-system-prompt", promptPath);
  args.push(`Task: ${task}`);
  return args;
}
