// Pure L5 sub-agent configuration helpers.

export interface SubAgentConfig {
  testMode?: boolean;
  agentsDir?: string;
  maxParallel?: number;
  maxOutputBytes?: number;
}

export const DEFAULT_SUBAGENT_CONFIG: Required<Pick<SubAgentConfig, "maxParallel" | "maxOutputBytes">> = {
  maxParallel: 4,
  maxOutputBytes: 50 * 1024,
};

export function normalizeSubAgentConfig(config: SubAgentConfig): Required<SubAgentConfig> {
  return {
    testMode: config.testMode ?? false,
    agentsDir: config.agentsDir ?? "~/.pi/agent/agents",
    maxParallel: config.maxParallel ?? DEFAULT_SUBAGENT_CONFIG.maxParallel,
    maxOutputBytes: config.maxOutputBytes ?? DEFAULT_SUBAGENT_CONFIG.maxOutputBytes,
  };
}
