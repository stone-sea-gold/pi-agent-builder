// L4 Pi adapter: shows how to subscribe to lifecycle events.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { shouldResetState, type SessionStartLike } from "./events-core";

export interface LifecycleConfig {
  onSessionStart?: () => void | Promise<void>;
  onToolCall?: () => void | Promise<void>;
}

export function registerLifecycle(
  pi: ExtensionAPI,
  config: LifecycleConfig = {},
): void {
  pi.on("session_start", async (event, ctx) => {
    if (shouldResetState(event as SessionStartLike)) {
      await config.onSessionStart?.();
      ctx.ui.notify?.("Session started", "info");
    }
  });

  if (config.onToolCall) {
    pi.on("tool_call", async () => {
      await config.onToolCall?.();
      return undefined;
    });
  }
}
