// Shared contracts for L4/L5 capability modules.
// Pure modules should implement `create*Module` and return an AgentModule.
// Pi adapter modules should call `module.register(pi, config)`.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export interface BaseModuleConfig {
  /** Set to false to keep the module installed but disabled at runtime. */
  enabled?: boolean;
}

export interface AgentModule<C extends BaseModuleConfig = BaseModuleConfig> {
  name: string;
  register(pi: ExtensionAPI, config: C): void | Promise<void>;
  reset?(): void;
}

export type ModuleFactory<C extends BaseModuleConfig> = (
  config: C,
) => AgentModule<C>;

/** Convenience helper for modules that only need to register once. */
export function defineModule<C extends BaseModuleConfig>(
  name: string,
  register: AgentModule<C>["register"],
  reset?: AgentModule<C>["reset"],
): AgentModule<C> {
  return { name, register, reset };
}
