// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // Example tool. The meta-agent replaces/extends this with the agent's tools.
  echo(input) {
    return String(input.message ?? "");
  },
};
