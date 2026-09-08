// Pure L5 MCP configuration helpers.

export interface MCPServerConfig {
  name: string;
  command?: string;
  url?: string;
  env?: Record<string, string>;
}

export interface MCPConfig {
  servers: MCPServerConfig[];
  testMode?: boolean;
}

export function normalizeMCPConfig(config: MCPConfig): Required<MCPConfig> {
  return {
    servers: config.servers ?? [],
    testMode: config.testMode ?? false,
  };
}
