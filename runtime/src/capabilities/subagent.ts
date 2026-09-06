import { Type } from "@sinclair/typebox";
import type { PiAgentPlugin } from "../types.js";

export interface SubAgentCapabilityConfig {
  testMode?: boolean;
  agentsDir?: string;
  maxParallel?: number;
  maxOutputBytes?: number;
}

export function createSubAgentCapability(config: SubAgentCapabilityConfig): PiAgentPlugin {
  return {
    id: "capability.subagent",
    name: "Sub-agent Capability",
    version: "0.1.0",
    async activate(ctx) {
      const testMode = config.testMode ?? false;
      ctx.pi.registerTool({
        name: "run_subagent",
        label: "Run Subagent",
        description: "Run a task in a separate agent context.",
        parameters: Type.Object({
          agent: Type.String({ description: "Agent name" }),
          task: Type.String({ description: "Task description" }),
        }),
        async execute(_id, params) {
          if (testMode) {
            return {
              content: [{ type: "text", text: `[test-mode] ${params.agent} completed: ${params.task}` }],
              details: { mode: "test" },
            };
          }
          return {
            content: [{ type: "text", text: `Would run ${params.agent} on task: ${params.task}` }],
            details: undefined,
          };
        },
      });
    },
  };
}
