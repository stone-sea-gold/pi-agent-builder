// L5 Pi adapter: sub-agent tool skeleton.
// In testMode it returns deterministic results; real mode should spawn `pi`.

import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  normalizeSubAgentConfig,
  type SubAgentConfig,
} from "./subagent-core";

export function registerSubAgent(
  pi: ExtensionAPI,
  config: SubAgentConfig = {},
): void {
  const normalized = normalizeSubAgentConfig(config);

  pi.registerTool({
    name: "run_subagent",
    label: "Run Subagent",
    description: "Run a task in a separate agent context.",
    parameters: Type.Object({
      agent: Type.String({ description: "Agent name" }),
      task: Type.String({ description: "Task description" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      if (normalized.testMode) {
        return {
          content: [{
            type: "text",
            text: `[test-mode] ${params.agent} completed: ${params.task}`,
          }],
          details: { mode: "test" },
        };
      }

      // TODO: spawn a real `pi` subprocess with the selected agent definition.
      return {
        content: [{
          type: "text",
          text: `Would run ${params.agent} on task: ${params.task}`,
        }],
        details: undefined,
      };
    },
  });
}
