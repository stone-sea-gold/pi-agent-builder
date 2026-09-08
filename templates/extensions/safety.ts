// L4 Pi adapter: registers a permission gate on tool_call events.

import type { ExtensionAPI, ToolCallEvent } from "@earendil-works/pi-coding-agent";
import {
  isBlockedCommand,
  needsConfirmation,
  type PermissionGateConfig,
} from "./safety-core";

export function registerPermissionGate(
  pi: ExtensionAPI,
  config: PermissionGateConfig,
): void {
  pi.on("tool_call", async (event: ToolCallEvent, ctx) => {
    if (isBlockedCommand(event, config)) {
      return {
        block: true,
        reason: config.blockReason ?? "Blocked by permission gate",
      };
    }

    if (needsConfirmation(event, config)) {
      if (!ctx.hasUI) {
        return {
          block: true,
          reason: "Command requires confirmation but UI is unavailable",
        };
      }
      const command = String((event.input as Record<string, unknown>).command ?? "");
      const ok = await ctx.ui.confirm("Allow command?", command);
      if (!ok) return { block: true, reason: "Blocked by user" };
    }

    return undefined;
  });
}
