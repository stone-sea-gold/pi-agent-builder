// Pi adapter: lets a generated agent discover, read/use, and create skills at runtime.

import { Type } from "@sinclair/typebox";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { PiAgentPlugin } from "../types.js";
import {
  createSkill,
  listSkills,
  parseSkillContent,
  readSkill,
  type CreateSkillInput,
} from "./skills-core.js";

export interface SkillsCapabilityConfig {
  skillDirs?: string[];
  defaultSkillDir?: string;
  reloadAfterCreate?: boolean;
}

function resolveSkillDirs(config: SkillsCapabilityConfig): string[] {
  const dirs = config.skillDirs ?? [
    join(process.cwd(), ".pi", "skills"),
    join(process.env.HOME ?? process.cwd(), ".pi", "agent", "skills"),
  ];
  return [...new Set(dirs)];
}

export function createSkillsCapability(config: SkillsCapabilityConfig = {}): PiAgentPlugin {
  return {
    id: "capability.skills",
    name: "Skills Capability",
    version: "0.1.0",
    async activate(ctx) {
      const pi = ctx.pi;
      const skillDirs = resolveSkillDirs(config);

      pi.registerTool({
        name: "list_skills",
        label: "List Skills",
        description: "List all available skills from the configured skill directories.",
        parameters: Type.Object({}),
        async execute() {
          const all = skillDirs.flatMap((dir) => listSkills(dir));
          const text = all.length
            ? all.map((s) => `- ${s.name}: ${s.description}`).join("\n")
            : "(no skills found)";
          return {
            content: [{ type: "text", text }],
            details: { skills: all } as any,
          };
        },
      });

      pi.registerTool({
        name: "read_skill",
        label: "Read Skill",
        description: "Read the full content of a skill by name.",
        parameters: Type.Object({
          name: Type.String({ description: "Skill name" }),
        }),
        async execute(_id, params) {
          for (const dir of skillDirs) {
            const skill = readSkill(dir, params.name);
            if (skill) {
              const content = readFileSync(skill.filePath, "utf-8");
              return {
                content: [{ type: "text", text: content }],
                details: { path: skill.filePath } as any,
              };
            }
          }
          return {
            content: [{ type: "text", text: `Skill not found: ${params.name}` }],
            details: { found: false } as any,
          };
        },
      });

      pi.registerTool({
        name: "use_skill",
        label: "Use Skill",
        description: "Read a skill and return its instructions for the current task.",
        parameters: Type.Object({
          name: Type.String({ description: "Skill name" }),
        }),
        async execute(_id, params) {
          for (const dir of skillDirs) {
            const skill = readSkill(dir, params.name);
            if (skill) {
              const content = readFileSync(skill.filePath, "utf-8");
              const parsed = parseSkillContent(content);
              const text = parsed.body
                ? `Using skill "${params.name}":\n\n${parsed.body}`
                : content;
              return {
                content: [{ type: "text", text }],
                details: { path: skill.filePath } as any,
              };
            }
          }
          return {
            content: [{ type: "text", text: `Skill not found: ${params.name}` }],
            details: { found: false } as any,
          };
        },
      });

      pi.registerTool({
        name: "create_skill",
        label: "Create Skill",
        description: "Create a new SKILL.md from a name, description, and instructions.",
        parameters: Type.Object({
          name: Type.String({ description: "Skill name" }),
          description: Type.String({ description: "One-line description" }),
          instructions: Type.String({ description: "Skill instructions body" }),
        }),
        async execute(_id, params) {
          const input: CreateSkillInput = {
            name: params.name,
            description: params.description,
            instructions: params.instructions,
          };

          const targetDir = config.defaultSkillDir ?? skillDirs[0];
          if (!targetDir) {
            return {
              content: [{ type: "text", text: "No skill directory configured." }],
              details: { created: false } as any,
            };
          }

          try {
            const { filePath } = createSkill(targetDir, input);
            let note = "";
            if (config.reloadAfterCreate) {
              pi.sendUserMessage("/reload-runtime", { deliverAs: "followUp" });
              note = " Reload queued.";
            }
            return {
              content: [
                { type: "text", text: `Skill created at ${filePath}.${note}` },
              ],
              details: { created: true, path: filePath } as any,
            };
          } catch (error: any) {
            return {
              content: [{ type: "text", text: `Failed to create skill: ${error.message}` }],
              details: { created: false } as any,
            };
          }
        },
      });
    },
  };
}

