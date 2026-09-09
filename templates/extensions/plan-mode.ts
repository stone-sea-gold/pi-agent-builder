// L5 Pi adapter: stateful plan mode with read-only restrictions and step tracking.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  applyDoneMarkers,
  extractPlanSteps,
  isBashCommandAllowed,
  isToolDisabled,
  type PlanModeConfig,
  type PlanStep,
} from "./plan-mode-core";

export function registerPlanMode(pi: ExtensionAPI, config: PlanModeConfig = {}): void {
  let enabled = false;
  let planText = "";
  let steps: PlanStep[] = [];

  const disabledTools = new Set(config.disabledTools ?? ["write", "edit"]);
  const allowedCommands = new Set(
    config.allowedBashCommands ?? ["ls", "cat", "grep", "find", "pwd"],
  );
  const commandName = config.commandName ?? "plan";

  pi.registerCommand(commandName, {
    description: "Toggle read-only plan mode",
    handler: async (_args, ctx) => {
      enabled = !enabled;
      if (ctx.hasUI) {
        ctx.ui.notify(
          enabled ? "Plan mode enabled (read-only)" : "Plan mode disabled (full access)",
          "info",
        );
      }
    },
  });

  pi.registerCommand("todos", {
    description: "Show plan step progress",
    handler: async (_args, ctx) => {
      const text = steps.length
        ? steps
            .map((s) => `${s.done ? "[x]" : "[ ]"} ${s.index}. ${s.text}`)
            .join("\n")
        : "(no plan steps yet)";
      if (ctx.hasUI) ctx.ui.notify(`Plan progress:\n${text}`, "info");
    },
  });

  pi.on("tool_call", async (event) => {
    if (!enabled) return undefined;

    if (isToolDisabled(event.toolName, disabledTools)) {
      return { block: true, reason: "Tool disabled in plan mode" };
    }

    if (event.toolName === "bash") {
      const command = String((event.input as Record<string, unknown>).command ?? "");
      if (!isBashCommandAllowed(command, allowedCommands)) {
        return { block: true, reason: "Command not allowed in plan mode" };
      }
    }

    return undefined;
  });

  pi.on("message_end", async (event) => {
    // Heuristic: capture Plan: sections from assistant messages for step tracking.
    const raw = (event.message as any).content;
    if (raw === undefined) return undefined;
    const text = typeof raw === "string" ? raw : JSON.stringify(raw);
    if (/Plan:/i.test(text)) {
      planText = text;
      steps = applyDoneMarkers(extractPlanSteps(planText), planText);
    }
    return undefined;
  });
}
