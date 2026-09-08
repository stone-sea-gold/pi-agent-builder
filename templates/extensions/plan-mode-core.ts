// Pure L5 plan-mode helpers.

export interface PlanModeConfig {
  allowedBashCommands?: string[];
  disabledTools?: string[];
  commandName?: string;
}

export function isToolDisabled(
  toolName: string,
  disabledTools: Set<string>,
): boolean {
  return disabledTools.has(toolName);
}

export function isBashCommandAllowed(
  command: string,
  allowedCommands: Set<string>,
): boolean {
  const first = command.trim().split(/\s+/)[0] ?? "";
  return allowedCommands.has(first);
}
