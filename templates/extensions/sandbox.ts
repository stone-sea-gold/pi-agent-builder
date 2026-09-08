// L5 Pi adapter: sandbox skeleton.
// This skeleton normalizes config and can be extended with the official
// @anthropic-ai/sandbox-runtime implementation from Pi's sandbox example.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { normalizeSandboxConfig, type SandboxConfig } from "./sandbox-core";

export function registerSandbox(pi: ExtensionAPI, config: SandboxConfig = {}): void {
  const normalized = normalizeSandboxConfig(config);

  // Skeleton: only logs config. A full implementation should override the
  // bash tool with sandboxed operations when supported by the platform.
  pi.registerCommand("sandbox", {
    description: "Show sandbox configuration",
    handler: async (_args, ctx) => {
      const summary = normalized.enabled
        ? `Sandbox enabled (${normalized.network?.allowedDomains?.length ?? 0} allowed domains)`
        : "Sandbox disabled";
      ctx.ui.notify?.(summary, "info");
    },
  });
}
