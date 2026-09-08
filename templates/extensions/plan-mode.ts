// L5 Pi adapter: plan mode skeleton.
// In a full implementation the enabled state should be toggled by a command.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  isBashCommandAllowed,
  isToolDisabled,
  type PlanModeConfig,
} from "./plan-mode-core";

export function registerPlanMode(pi: ExtensionAPI, config: PlanModeConfig = {}): void {
  const disabledTools = new Set(config.disabledTools ?? ["write", "edit"]);
  const allowedCommands = new Set(
    config.allowedBashCommands ?? ["ls", "cat", "grep", "find", "pwd"],
  );

  pi.registerCommand(config.commandName ?? "plan", {
    description: "Toggle read-only plan mode (skeleton)",
    handler: async (_args, ctx) => {
      ctx.ui.notify?.("Plan mode toggled (skeleton)", "info");
    },
  });

  pi.on("tool_call", async (event) => {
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
}
