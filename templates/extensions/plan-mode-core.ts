// Pure L5 plan-mode helpers.

export interface PlanModeConfig {
  allowedBashCommands?: string[];
  disabledTools?: string[];
  commandName?: string;
}

export interface PlanStep {
  index: number;
  text: string;
  done: boolean;
}

export function isToolDisabled(toolName: string, disabledTools: Set<string>): boolean {
  return disabledTools.has(toolName);
}

export function isBashCommandAllowed(command: string, allowedCommands: Set<string>): boolean {
  const first = command.trim().split(/\s+/)[0] ?? "";
  return allowedCommands.has(first);
}

export function extractPlanSteps(text: string): PlanStep[] {
  const lines = text.split("\n");
  const steps: PlanStep[] = [];
  let inPlan = false;
  let index = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^Plan:/i.test(trimmed)) {
      inPlan = true;
      continue;
    }
    if (!inPlan) continue;
    const m = /^(\d+)[.)]\s+(.+)$/.exec(trimmed);
    if (m) {
      index++;
      steps.push({ index, text: m[2].trim(), done: false });
    }
  }
  return steps;
}

export function applyDoneMarkers(steps: PlanStep[], text: string): PlanStep[] {
  const doneIndexes = new Set<number>();
  const re = /\[DONE:(\d+)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    doneIndexes.add(Number(m[1]));
  }
  return steps.map((step) => ({ ...step, done: doneIndexes.has(step.index) }));
}
