// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // Evaluate a math expression and return the result as a string.
  calculate(input) {
    const expression = String(input.expression ?? "");
    // Only allow arithmetic characters so eval() never executes arbitrary code.
    if (expression.trim() === "" || !/^[0-9+\-*/().\s]+$/.test(expression)) {
      throw new Error(`Unsupported expression: "${expression}"`);
    }
    return String(eval(expression));
  },
};