// Pure L4 permission-gate logic. No Pi imports here so it can be unit tested.

export interface ToolCallLike {
  toolName: string;
  input: Record<string, unknown>;
}

export interface PermissionGateConfig {
  blockPatterns: RegExp[];
  confirmPatterns: RegExp[];
  blockReason?: string;
}

export function isBlockedCommand(
  event: ToolCallLike,
  config: PermissionGateConfig,
): boolean {
  if (event.toolName !== "bash") return false;
  const command = String(event.input.command ?? "");
  return config.blockPatterns.some((re) => re.test(command));
}

export function needsConfirmation(
  event: ToolCallLike,
  config: PermissionGateConfig,
): boolean {
  if (event.toolName !== "bash") return false;
  const command = String(event.input.command ?? "");
  return config.confirmPatterns.some((re) => re.test(command));
}
