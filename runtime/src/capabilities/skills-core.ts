// Pure skill management helpers: discover, read, validate, and create SKILL.md files.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

export interface SkillMeta {
  name: string;
  description: string;
  path: string;
  filePath: string;
}

export interface CreateSkillInput {
  name: string;
  description: string;
  instructions: string;
}

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;

function parseNameDescription(raw: string): { name?: string; description?: string } {
  const name = raw.match(/^name:\s*(.+)$/m)?.[1]?.trim();
  const description = raw.match(/^description:\s*(.+)$/m)?.[1]?.trim();
  return { name, description };
}

export function listSkills(dir: string): SkillMeta[] {
  if (!existsSync(dir)) return [];

  const results: SkillMeta[] = [];
  for (const entry of readdirSync(dir)) {
    const filePath = join(dir, entry, "SKILL.md");
    if (!existsSync(filePath)) continue;
    const content = readFileSync(filePath, "utf-8");
    const parsed = parseSkillContent(content);
    results.push({
      name: parsed.name ?? entry,
      description: parsed.description ?? "",
      path: join(dir, entry),
      filePath,
    });
  }
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

export function readSkill(dir: string, name: string): SkillMeta | undefined {
  return listSkills(dir).find((s) => s.name === name);
}

export function parseSkillContent(content: string): {
  name?: string;
  description?: string;
  body?: string;
} {
  const m = FRONTMATTER_RE.exec(content);
  if (!m) return { body: content.trim() };
  const meta = parseNameDescription(m[1]);
  return { ...meta, body: m[2]?.trim() ?? "" };
}

export function buildSkillContent(input: CreateSkillInput): string {
  return [
    "---",
    `name: ${input.name}`,
    `description: ${input.description}`,
    "---",
    "",
    input.instructions.trim(),
    "",
  ].join("\n");
}

export function createSkill(
  dir: string,
  input: CreateSkillInput,
): { filePath: string; content: string } {
  const content = buildSkillContent(input);
  const parsed = parseSkillContent(content);
  if (!parsed.name || !parsed.description) {
    throw new Error("Skill must have a non-empty name and description");
  }

  const skillDir = join(dir, input.name);
  mkdirSync(skillDir, { recursive: true });
  const filePath = join(skillDir, "SKILL.md");
  writeFileSync(filePath, content, "utf-8");
  return { filePath, content };
}
