// Pure L5 sandbox configuration helpers.

export interface SandboxConfig {
  enabled?: boolean;
  network?: { allowedDomains?: string[]; deniedDomains?: string[] };
  filesystem?: { denyRead?: string[]; allowWrite?: string[]; denyWrite?: string[] };
}

export function normalizeSandboxConfig(config: SandboxConfig): Required<SandboxConfig> {
  return {
    enabled: config.enabled ?? false,
    network: {
      allowedDomains: config.network?.allowedDomains ?? [],
      deniedDomains: config.network?.deniedDomains ?? [],
    },
    filesystem: {
      denyRead: config.filesystem?.denyRead ?? [],
      allowWrite: config.filesystem?.allowWrite ?? [],
      denyWrite: config.filesystem?.denyWrite ?? [],
    },
  };
}
