import type { PiAgentPlugin, PluginContext } from "./types.js";

export class PluginRegistry {
  private readonly plugins = new Map<string, PiAgentPlugin>();

  register(plugin: PiAgentPlugin): void {
    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin already registered: ${plugin.id}`);
    }
    this.plugins.set(plugin.id, plugin);
  }

  get(id: string): PiAgentPlugin | undefined {
    return this.plugins.get(id);
  }

  list(): PiAgentPlugin[] {
    return [...this.plugins.values()];
  }

  async activateAll(ctx: PluginContext): Promise<void> {
    for (const plugin of this.plugins.values()) {
      await plugin.activate(ctx);
    }
  }

  async deactivateAll(): Promise<void> {
    for (const plugin of this.plugins.values()) {
      await plugin.deactivate?.();
    }
  }
}
