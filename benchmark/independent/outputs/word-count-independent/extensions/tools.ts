// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

// Count words in a piece of text (whitespace-separated tokens).
export function countWords(text: string): number {
  const trimmed = (text ?? "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // count(text) -> statistics result string for the word-count agent.
  count(input) {
    const text = String(input.text ?? "");
    const words = countWords(text);
    const chars = text.length;
    return `${words} word${words === 1 ? "" : "s"}, ${chars} characters`;
  },
};