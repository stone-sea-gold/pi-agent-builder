// Sub-agent capability: testMode returns deterministic results; real mode
// spawns an isolated pi subprocess per task via IsolationSandbox.

import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { PiAgentPlugin } from "../types.js";
import type { AgentInstance } from "../isolation/types.js";
import { createIsolationSandbox, IsolationSandbox } from "./sandbox.js";

export interface SubAgentCapabilityConfig {
  testMode?: boolean;
  agentsDir?: string;
  maxParallel?: number;
  maxOutputBytes?: number;
  command?: string;
  sandbox?: IsolationSandbox;
}

function waitForExit(instance: AgentInstance, signal: AbortSignal): Promise<void> {
  if (!instance.process?.pid) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const onAbort = () => resolve();
    const onExit = () => resolve();
    instance.process!.once("exit", onExit);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function createSubAgentCapability(config: SubAgentCapabilityConfig = {}): PiAgentPlugin {
  return {
    id: "capability.subagent",
    name: "Sub-agent Capability",
    version: "0.1.0",
    async activate(ctx) {
      const testMode = config.testMode ?? false;
      const sandbox = config.sandbox ?? createIsolationSandbox({
        maxParallel: config.maxParallel ?? 4,
      });

      ctx.pi.registerTool({
        name: "run_subagent",
        label: "Run Subagent",
        description: "Run a task in a separate agent context.",
        parameters: Type.Object({
          agent: Type.String({ description: "Agent name" }),
          task: Type.String({ description: "Task description" }),
        }),
        async execute(_id, params, _signal, _onUpdate, _ctx) {
          if (testMode) {
            return {
              content: [{ type: "text", text: `[test-mode] ${params.agent} completed: ${params.task}` }],
              details: { mode: "test" },
            };
          }

          const prompt = `You are ${params.agent}. Complete the following task.\n\nTask: ${params.task}`;
          const instance = await sandbox.run(
            {
              id: `${params.agent}-${Date.now()}`,
              cwd: process.cwd(),
              piHome: process.cwd(),
              command: config.command ?? "pi",
              args: ["--system-prompt", prompt, "--no-session", "-p", params.task],
            },
            async (agent, signal) => {
              await waitForExit(agent, signal);
            },
          );

          const output = instance.logs.join("").trim() || "(no output)";
          return {
            content: [{ type: "text", text: output }],
            details: { agent: params.agent, pid: instance.pid, logs: instance.logs },
          };
        },
      });
    },
  };
}
