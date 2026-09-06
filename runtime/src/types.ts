import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export interface PluginContext {
  pi: ExtensionAPI;
  config: Record<string, unknown>;
}

export interface PiAgentPlugin {
  id: string;
  name: string;
  version: string;
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}
